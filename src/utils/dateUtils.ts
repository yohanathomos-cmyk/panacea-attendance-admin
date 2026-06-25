export const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
export const bnMonths = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];

export const toBnNum = (input: string | number): string => {
  return String(input).replace(/[0-9]/g, (w) => bnDigits[+w]);
};

export const getTodayDateStr = (): string => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export const formatBengaliDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts.map(Number);
  if (isNaN(y) || isNaN(m) || isNaN(d)) return dateStr;
  
  const dayBn = toBnNum(d);
  const monthBn = bnMonths[m - 1] || '';
  const yearBn = toBnNum(y);
  
  return `${dayBn} ${monthBn}, ${yearBn}`;
};

export const getLiveBengaliTime = (now: Date): string => {
  let hours = now.getHours();
  const minutes = now.getMinutes();
  const seconds = now.getSeconds();
  
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12'
  
  const hStr = toBnNum(String(hours).padStart(2, '0'));
  const mStr = toBnNum(String(minutes).padStart(2, '0'));
  const sStr = toBnNum(String(seconds).padStart(2, '0'));
  
  return `${hStr}:${mStr}:${sStr} ${ampm}`;
};
