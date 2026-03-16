export interface AccessResponseDto {
  command: 'OPEN' | 'DENY';
  reason?: string;
}
