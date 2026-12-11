'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Step1CourseSetup } from '@/components/Step1CourseSetup';
import { BookPlus, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function NewCoursePage() {
  const router = useRouter();

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-2">
        <Link
          href="/"
          className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Dashboard</span>
        </Link>
        <span className="text-slate-300">/</span>
        <span className="text-xs font-semibold text-slate-700">New Course</span>
      </div>

      <Step1CourseSetup
        onSaved={(createdCourse) => {
          router.push(`/courses/${createdCourse.id}?step=2`);
        }}
      />
    </div>
  );
}

