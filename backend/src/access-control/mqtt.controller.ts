import { Controller, Logger, Inject } from '@nestjs/common';
import { MessagePattern, Payload, Ctx, MqttContext, ClientProxy } from '@nestjs/microservices';
import { AccessControlService } from './access-control.service';

@Controller()
export class MqttController {
  private readonly logger = new Logger(MqttController.name);

  constructor(
    private readonly accessControlService: AccessControlService,
    @Inject('MQTT_CLIENT') private readonly mqttClient: ClientProxy,
  ) {}

  @MessagePattern('sams/door/request')
  async handleAccessRequest(
    @Payload() data: { mac_address: string; rfid_uid: string },
    @Ctx() context: MqttContext,
  ) {
    this.logger.log(`[MQTT] Đã nhận tín hiệu từ ${context.getTopic()}`);

    try {
      // 1. Kiểm tra format đầu vào
      if (!data || !data.mac_address || !data.rfid_uid) {
        throw new Error('Thiếu mac_address hoặc rfid_uid');
      }

      this.logger.debug(`Data: MAC=${data.mac_address}, UID=${data.rfid_uid}`);

      // 2. Gọi logic xác thực (Bước 2.4)
      const result = await this.accessControlService.verifyAccess({
        mac_address: data.mac_address,
        rfid_uid: data.rfid_uid,
      });

      // 3. Chuẩn bị payload trả về (OPEN hoặc DENY)
      const responsePayload = {
        command: result.command,
      };

      // 4. Publish kết quả ngược lại cho mạch ESP32
      const responseTopic = `sams/door/response/${data.mac_address}`;
      this.mqttClient.emit(responseTopic, responsePayload);
      
      this.logger.log(`[MQTT] Đã trả kết quả [${result.command}] về topic: ${responseTopic}`);

    } catch (error: any) {
      this.logger.error(`[MQTT] Có lỗi xảy ra khi xử lý thẻ: ${error.message}`);
      
      // Bọc try-catch, nếu lỗi luôn từ chối mở cửa
      if (data && data.mac_address) {
        const errorResponse = { command: 'DENY', reason: 'Lỗi hệ thống' };
        this.mqttClient.emit(`sams/door/response/${data.mac_address}`, errorResponse);
      }
    }
  }
}
