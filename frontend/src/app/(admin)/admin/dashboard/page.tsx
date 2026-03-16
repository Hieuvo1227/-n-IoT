export default function DashboardPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
      <p className="mt-2 text-sm text-gray-500">Overview of the SAMS system.</p>
      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Users', value: '—' },
          { label: 'Total Devices', value: '—' },
          { label: 'Access Today', value: '—' },
          { label: 'Alerts Today', value: '—' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">{stat.label}</p>
            <p className="mt-1 text-3xl font-semibold text-gray-800">{stat.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
