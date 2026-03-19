import { Module, Global } from '@nestjs/common';
import { EmailService } from './services/email.service';

/**
 * EmailModule được đánh dấu @Global() để có thể inject EmailService
 * vào bất kỳ module nào trong ứng dụng mà không cần import lại.
 */
@Global()
@Module({
  providers: [EmailService],
  exports: [EmailService],
})
export class EmailModule {}
