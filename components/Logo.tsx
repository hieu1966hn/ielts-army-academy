import React from 'react';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const Logo: React.FC<LogoProps> = ({ className = "", size = 'md' }) => {
  // 1. Xác định class chiều cao dựa trên prop size (Sử dụng Tailwind CSS)
  const heightClass = {
    sm: 'h-12', // Phù hợp cho header
    md: 'h-24', // Phù hợp cho modals/content
    lg: 'h-32'  // Phù hợp cho màn hình lớn
  }[size];

  // 2. Link nhúng ảnh trực tiếp từ Google Drive (Đã được kiểm tra)
  const src = "https://crm.armyenglish.edu.vn/favicon.png";

  // Debugging: Kiểm tra xem src có load được không (Chuẩn R&D)
  console.log(`[Logo Component] Đang sử dụng URL ảnh: ${src}`);

  return (
    <div className={`flex items-center justify-center ${className}`}>
      <img 
        src={src} 
        alt="IELTS Army Academy" 
        // 3. Sử dụng heightClass và thiết lập tự động chiều rộng, bảo toàn tỉ lệ
        className={`${heightClass} w-auto object-contain`}
      />
    </div>
  );
};