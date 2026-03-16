const mqtt = require('mqtt');

// Cấu hình
const MQTT_BROKER = 'mqtt://broker.emqx.io';
const MAC_ADDRESS = 'AA:BB:CC:11:22:33';
const REQUEST_TOPIC = 'sams/door/request';
const RESPONSE_TOPIC = `sams/door/response/${MAC_ADDRESS}`;

// Kết nối tới broker
console.log(`Đang kết nối tới ${MQTT_BROKER}...`);
const client = mqtt.connect(MQTT_BROKER);

client.on('connect', () => {
  console.log('✅ Đã kết nối MQTT Broker thành công!');
  
  // Đăng ký nhận kết quả (OPEN/DENY) từ backend
  client.subscribe(RESPONSE_TOPIC, (err) => {
    if (!err) {
      console.log(`📡 Đã subscribe chờ lệnh tại: ${RESPONSE_TOPIC}`);
    } else {
      console.error('Lỗi subscribe:', err);
    }
  });

  // Bắt đầu chu trình quẹt thẻ tự động
  startMockSwiping();
});

// Xử lý khi nhận được tin nhắn từ Backend
client.on('message', (topic, message) => {
  if (topic === RESPONSE_TOPIC) {
    try {
      const data = JSON.parse(message.toString());
      
      // Định dạng in ra console có màu theo lệnh
      if (data.command === 'OPEN') {
        // \x1b[32m là màu xanh lá, \x1b[0m reset màu
        console.log(`\x1b[32m[${new Date().toLocaleTimeString()}] 🟢 LỆNH TỪ BACKEND: >>> OPEN <<< CỬA ĐÃ MỞ!\x1b[0m`);
      } else if (data.command === 'DENY') {
        // \x1b[31m là màu đỏ
        const reason = data.reason ? ` - Lý do: ${data.reason}` : '';
        console.log(`\x1b[31m[${new Date().toLocaleTimeString()}] 🔴 LỆNH TỪ BACKEND: >>> DENY <<< TỪ CHỐI TRUY CẬP!${reason}\x1b[0m`);
      }
    } catch (e) {
      console.error('Lỗi parse JSON phản hồi:', message.toString());
    }
  }
});

// Hàm mô phỏng hành vi quét thẻ của mạch ESP32
function swipeCard(uid) {
  const payload = JSON.stringify({
    mac_address: MAC_ADDRESS,
    rfid_uid: uid
  });

  console.log(`\n[${new Date().toLocaleTimeString()}] 💳 Gửi tín hiệu quẹt thẻ UID: [ ${uid} ]...`);
  client.publish(REQUEST_TOPIC, payload);
}

// Chạy tự động
function startMockSwiping() {
  console.log('\n=======================================');
  console.log('BẮT ĐẦU CHẠY GIẢ LẬP ESP32 MỖI 5 GIÂY');
  console.log('=======================================\n');

  // Danh sách các thẻ xen kẽ để test
  // Lưu ý: Các thẻ này có thể chưa tồn tại trong DB, nên ban đầu sẽ trả về DENY
  const testCards = [
    'CARD_TEST_123', // Thẻ ngẫu nhiên (chắc chắn DENY)
    'VALID_CARD_001', // Thẻ có thể cài đặt sẵn
    'EXPIRED_CARD_999' // Thẻ hết hạn
  ];

  let i = 0;
  setInterval(() => {
    swipeCard(testCards[i % testCards.length]);
    i++;
  }, 5000); // Lặp lại mỗi 5 giây
}
