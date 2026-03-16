// DTO tạo mới Device, dùng cho REST API /devices (POST).
// Bao gồm zoneId để gắn thiết bị vào một vùng cụ thể.

export class CreateDeviceDto {
  mac_address: string;
  device_name: string;
  zoneId?: number;
}
