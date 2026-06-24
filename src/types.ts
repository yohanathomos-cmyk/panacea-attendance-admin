/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Student {
  id: string; // Internal UUID or unique timestamp ID
  studentId: string; // School visible Unique ID (e.g., PHS-2601)
  nameEn: string;
  nameBn: string;
  studentClass: string; // e.g., "Class 6", "Class 7"
  roll: string;
  guardianPhone: string;
  photoUrl?: string;
  createdAt: string;
}

export interface Teacher {
  id: string;
  teacherId: string; // Unique ID (e.g., PHT-101)
  nameEn: string;
  nameBn: string;
  designation: string; // e.g., "Headmaster", "Assistant Teacher"
  phone: string;
  shiftInTime: string; // Expected arrival time, e.g., "09:00"
  photoUrl?: string;
  createdAt: string;
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Late';

export interface AttendanceRecord {
  id: string;
  userId: string; // Refers to studentId or teacherId
  userType: 'student' | 'teacher';
  nameBn: string;
  nameEn: string;
  studentClass?: string;
  roll?: string;
  status: AttendanceStatus;
  timestamp: string; // ISO string or format HH:MM:SS
  date: string; // YYYY-MM-DD
  method: 'QR' | 'Manual';
}

export interface SMSLog {
  id: string;
  recipientName: string;
  phone: string;
  message: string;
  type: 'Absence' | 'Notice';
  status: 'sent' | 'pending' | 'failed';
  timestamp: string;
}

export interface SchoolSettings {
  schoolName: string;
  schoolNameEn: string;
  logoUrl: string;
  shiftStartTime: string; // Default e.g. "09:00"
  lateCutoffTime: string; // Cutoff for Late, e.g. "09:15"
  absenceCutoffTime: string; // Auto-SMS time check, e.g. "10:00"
  smsTemplate: string;
}

export interface StudentFeeRecord {
  id: string;
  studentId: string;
  studentNameBn: string;
  studentClass: string;
  roll: string;
  month: string; // Bangla month name or English month (e.g. "জানুয়ারি", "ফেব্রুয়ারি")
  year: string;
  feeType: string; // e.g., "টিউশন ফি", "পরীক্ষা ফি", "ভর্তি ফি", "অন্যান্য"
  amount: number;
  paidAmount: number;
  dueAmount: number;
  status: 'Paid' | 'Unpaid' | 'Partial'; // 'Paid' = পরিশোধিত, 'Unpaid' = বকেয়া, 'Partial' = আংশিক
  paymentDate?: string;
  paymentMethod?: string;
  notes?: string;
}

export interface TeacherSalaryRecord {
  id: string;
  teacherId: string;
  teacherNameBn: string;
  designation: string;
  month: string;
  year: string;
  basicSalary: number;
  allowances: number;
  deductions: number;
  netPayable: number;
  paidAmount: number;
  status: 'Paid' | 'Unpaid'; // 'Paid' = পরিশোধিত, 'Unpaid' = বকেয়া
  paymentDate?: string;
  paymentMethod?: string;
  notes?: string;
}

export interface ClassOption {
  value: string;
  labelBn: string;
}

export const AVAILABLE_CLASSES: ClassOption[] = [
  { value: 'Nursery', labelBn: 'নার্সারি (Nursery)' },
  { value: 'KG', labelBn: 'কেজি (KG)' },
  { value: 'Class 1', labelBn: '১ম শ্রেণি (Class 1)' },
  { value: 'Class 2', labelBn: '২য় শ্রেণি (Class 2)' },
  { value: 'Class 3', labelBn: '৩য় শ্রেণি (Class 3)' },
  { value: 'Class 4', labelBn: '৪র্থ শ্রেণি (Class 4)' },
  { value: 'Class 5', labelBn: '৫ম শ্রেণি (Class 5)' },
  { value: 'Class 6', labelBn: '৬ষ্ঠ শ্রেণি (Class 6)' },
  { value: 'Class 7', labelBn: '৭ম শ্রেণি (Class 7)' },
  { value: 'Class 8', labelBn: '৮ম শ্রেণি (Class 8)' },
  { value: 'Class 9', labelBn: '৯ম শ্রেণি (Class 9)' },
  { value: 'Class 10', labelBn: '১০ম শ্রেণি (Class 10)' }
];


