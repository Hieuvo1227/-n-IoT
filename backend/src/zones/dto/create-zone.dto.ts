// DTO tạo mới Zone, dùng cho REST API /zones (POST).

export class CreateZoneDto {
  zone_name: string;
  risk_level?: string;
}
