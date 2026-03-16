import { Card } from '@/components/shared/Card';
import { Table } from '@/components/shared/Table';

export default function ReportsPage() {
  const mockData = [
    { id: 1, type: 'Lịch sử Truy cập', status: 'Hoàn thành', date: '2026-03-16' },
    { id: 2, type: 'Thống kê Thiết bị', status: 'Hoàn thành', date: '2026-03-15' },
    { id: 3, type: 'Cảnh báo An ninh', status: 'Đang xử lý', date: '2026-03-16' },
  ];

  const columns = [
    { header: 'ID', accessor: 'id' as const },
    { header: 'Loại Báo cáo', accessor: 'type' as const },
    { header: 'Trạng thái', accessor: (item: any) => (
      <span className={`px-2 py-1 rounded-full text-xs font-bold ${
        item.status === 'Hoàn thành' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
      }`}>
        {item.status}
      </span>
    )},
    { header: 'Ngày tạo', accessor: 'date' as const },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Báo cáo Hệ thống</h1>
      <Card title="Danh sách Báo cáo gần đây" description="Xem và tải xuống các báo cáo định kỳ.">
        <Table columns={columns} data={mockData} />
      </Card>
    </div>
  );
}
