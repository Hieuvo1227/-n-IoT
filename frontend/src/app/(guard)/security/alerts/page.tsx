import { Card } from '@/components/shared/Card';
import { Table } from '@/components/shared/Table';

export default function SecurityAlertsPage() {
  const mockData = [
    { id: 1, type: 'Phát hiện Chuyển động', zone: 'Khu vực A - Tầng 1', time: '18:05:22', level: 'Trung bình' },
    { id: 2, type: 'Cửa mở quá lâu', zone: 'Cửa chính', time: '17:55:10', level: 'Cao' },
    { id: 3, type: 'Sai thẻ từ 3 lần', zone: 'Phòng Server', time: '17:40:05', level: 'Nghiêm trọng' },
  ];

  const columns = [
    { header: 'ID', accessor: 'id' as const },
    { header: 'Loại Cảnh báo', accessor: 'type' as const },
    { header: 'Vị trí', accessor: 'zone' as const },
    { header: 'Mức độ', accessor: (item: any) => (
      <span className={`px-2 py-1 rounded-full text-xs font-bold ${
        item.level === 'Nghiêm trọng' ? 'bg-red-100 text-red-700' : 
        item.level === 'Cao' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'
      }`}>
        {item.level}
      </span>
    )},
    { header: 'Thời gian', accessor: 'time' as const },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-red-600">Cảnh báo An ninh</h1>
      <Card title="Cảnh báo Thời gian thực" description="Theo dõi và phản ứng với các bất thường trong hệ thống.">
        <Table columns={columns} data={mockData} />
      </Card>
    </div>
  );
}
