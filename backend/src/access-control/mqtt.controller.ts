import { Controller, Logger, Inject } from '@nestjs/common';
import { MessagePattern, Payload, Ctx, MqttContext, ClientProxy } from '@nestjs/microservices';
import { AccessControlService } from './access-control.service';
import { DevicesService } from '../devices/devices.service';

@Controller()
export class MqttController {
  private readonly logger = new Logger(MqttController.name);

  constructor(
    private readonly accessControlService: AccessControlService,
    private readonly devicesService: DevicesService,
    @Inject('MQTT_CLIENT') private readonly mqttClient: ClientProxy,
  ) {}

  @MessagePattern('sams/door/request')
  async handleAccessRequest(
    @Payload() data: { mac_address: string; rfid_uid: string },
    @Ctx() context: MqttContext,
  ) {
    this.logger.log(`[MQTT] Đã nhận tín hiệu từ ${context.getTopic()}`);

    try {
      if (!data || !data.mac_address || !data.rfid_uid) {
        throw new Error('Thiếu mac_address hoặc rfid_uid');
      }

      const result = await this.accessControlService.verifyAccess({
        mac_address: data.mac_address,
        rfid_uid: data.rfid_uid,
      });

      const responsePayload = {
        command: result.command,
      };

      const responseTopic = `sams/door/response/${data.mac_address}`;
      this.mqttClient.emit(responseTopic, responsePayload);
      
      this.logger.log(`[MQTT] Đã trả kết quả [${result.command}] về topic: ${responseTopic}`);

    } catch (error: any) {
      this.logger.error(`[MQTT] Có lỗi xảy ra khi xử lý thẻ: ${error.message}`);
      
      if (data && data.mac_address) {
        const errorResponse = { command: 'DENY', reason: 'Lỗi hệ thống' };
        this.mqttClient.emit(`sams/door/response/${data.mac_address}`, errorResponse);
      }
    }
  }

  @MessagePattern('sams/node/heartbeat')
  async handleHeartbeat(
    @Payload() data: { mac_address: string; uptime: number; memory: number },
  ) {
    this.logger.debug(`[MQTT] Heartbeat received from ${data.mac_address} (Up: ${data.uptime}s, Mem: ${data.memory}KB)`);
    await this.devicesService.updateMetrics(data.mac_address, data.uptime, data.memory);
  }
}
