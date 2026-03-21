import React from 'react';

interface FloorPlanMapProps {
  alarmedZones: string[];
}

export const FloorPlanMap: React.FC<FloorPlanMapProps> = ({ alarmedZones }) => {
  // Helper to check if a specific zone is currently in ALARM state
  const checkAlarm = (zoneName: string) => {
    // Exact match or partial match
    return alarmedZones.some(az => z(az).includes(z(zoneName)) || z(zoneName).includes(z(az)));
  };

  const z = (str: string) => (str || '').toLowerCase();

  const getStyle = (zoneName: string) => {
    if (checkAlarm(zoneName)) {
      return 'fill-red-500 stroke-red-600 animate-pulse';
    }
    return 'fill-emerald-500 stroke-emerald-600';
  };

  const getBgStyle = (zoneName: string) => {
    if (checkAlarm(zoneName)) {
      return 'fill-red-50 stroke-red-200 transition-colors duration-500';
    }
    return 'fill-[#F8F9FA] stroke-[#E1E8ED] transition-colors duration-500';
  };

  return (
    <div className="w-full bg-white border border-[#F0F0F0] p-4 flex items-center justify-center overflow-hidden">
      <svg viewBox="0 0 800 500" className="w-full h-auto max-w-[800px] drop-shadow-sm">
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#F0F0F0" strokeWidth="1" />
          </pattern>
        </defs>
        
        {/* Background Grid */}
        <rect width="800" height="500" fill="url(#grid)" />

        {/* Outer Building Walls */}
        <rect x="50" y="50" width="700" height="400" fill="white" stroke="#262626" strokeWidth="4" />

        {/* ZONE: Cổng Chính (Main Hall) */}
        <rect x="50" y="50" width="300" height="200" className={getBgStyle('Cổng Chính')} strokeWidth="2" />
        <text x="200" y="150" textAnchor="middle" className="text-[12px] font-black font-sans uppercase tracking-[0.2em] fill-[#8C8C8C]">CỔNG CHÍNH / SẢNH LỄ TÂN</text>
        {/* Node */}
        <circle id="node-cong-chinh" cx="350" cy="150" r="12" className={getStyle('Cổng Chính')} strokeWidth="3" />
        
        {/* ZONE: Văn phòng Tầng 1 (Office) */}
        <rect x="350" y="50" width="400" height="200" className={getBgStyle('Văn phòng Tầng 1')} strokeWidth="2" />
        <text x="550" y="150" textAnchor="middle" className="text-[12px] font-black font-sans uppercase tracking-[0.2em] fill-[#8C8C8C]">VĂN PHÒNG TẦNG 1</text>
        {/* Node */}
        <circle id="node-van-phong" cx="350" cy="100" r="12" className={getStyle('Văn phòng Tầng 1')} strokeWidth="3" />

        {/* ZONE: Hành lang trung tâm */}
        <rect x="50" y="250" width="500" height="80" fill="#F0F4FF" stroke="#E1E8ED" strokeWidth="2" />
        <text x="300" y="295" textAnchor="middle" className="text-[10px] font-bold font-sans uppercase tracking-widest fill-[#4680FF]">HÀNH LANG TRUNG TÂM</text>

        {/* ZONE: Phòng Server (Server Room) - Highly Restricted */}
        <rect x="550" y="250" width="200" height="200" className={getBgStyle('Phòng Server')} strokeWidth="4" />
        <text x="650" y="340" textAnchor="middle" className="text-[12px] font-black font-sans uppercase tracking-[0.2em] fill-[#8C8C8C]">PHÒNG SERVER</text>
        <path d="M 600 360 L 700 360 M 600 370 L 700 370 M 600 380 L 700 380" stroke="#BFBFBF" strokeWidth="2" /> {/* Rack decoration */}
        {/* Node */}
        <circle id="node-server" cx="550" cy="350" r="12" className={getStyle('Phòng Server')} strokeWidth="3" />

        {/* ZONE: Phòng Kho (Storage) */}
        <rect x="50" y="330" width="250" height="120" className={getBgStyle('Phòng Kho')} strokeWidth="2" />
        <text x="175" y="395" textAnchor="middle" className="text-[12px] font-black font-sans uppercase tracking-[0.2em] fill-[#8C8C8C]">PHÒNG KHO</text>
        {/* Node */}
        <circle id="node-kho" cx="200" cy="330" r="12" className={getStyle('Phòng Kho')} strokeWidth="3" />

        {/* ZONE: Hầm Gửi Xe (Parking) */}
        <rect x="300" y="330" width="250" height="120" className={getBgStyle('Hầm Gửi Xe')} strokeWidth="2" />
        <text x="425" y="395" textAnchor="middle" className="text-[12px] font-black font-sans uppercase tracking-[0.2em] fill-[#8C8C8C]">HẦM GỬI XE</text>
        {/* Node */}
        <circle id="node-parking" cx="425" cy="330" r="12" className={getStyle('Hầm Gửi Xe')} strokeWidth="3" />

        {/* Legend / Key */}
        <rect x="60" y="460" width="15" height="15" className="fill-emerald-500" />
        <text x="85" y="472" className="text-[10px] font-bold font-sans uppercase fill-[#8C8C8C]">Bình thường</text>
        
        <rect x="180" y="460" width="15" height="15" className="fill-red-500 animate-pulse" />
        <text x="205" y="472" className="text-[10px] font-bold font-sans uppercase fill-[#8C8C8C]">Cảnh báo xâm nhập</text>
      </svg>
    </div>
  );
};
