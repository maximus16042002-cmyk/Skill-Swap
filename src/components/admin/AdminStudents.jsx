import React, { useMemo, useState } from 'react';
import { Star } from 'lucide-react';
import Avatar from '../ui/Avatar';
import Email from '../ui/Email';
import SearchBox from '../ui/SearchBox';
import { EmptyState, Pill } from '../ui/primitives';
import { rankStudents } from '../../utils/gamification';
import { COURSES } from '../../utils/constants';
import { joinWords, pluralize, shortCourse, timeAgo, toDate } from '../../utils/format';

const day = (value) => toDate(value)?.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

const AdminStudents = ({ data: { students, reviews } }) => {
  const [query, setQuery] = useState('');
  const [course, setCourse] = useState('');
  const ranked = useMemo(() => rankStudents(students, reviews), [students, reviews]);
  const q = query.trim().toLowerCase();
  const list = ranked.filter((s) => (!course || s.course === course)
    && [s.fullName, s.email, ...(s.skillsToTeach || [])].join(' ').toLowerCase().includes(q));

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_18rem]">
        <SearchBox label="Search students" value={query} onChange={setQuery} placeholder="Name, email or skill" />
        <select value={course} onChange={(e) => setCourse(e.target.value)} className="field cursor-pointer" aria-label="Course">
          <option value="">All courses</option>
          {COURSES.map((c) => <option key={c} value={c}>{shortCourse(c)}</option>)}
        </select>
      </div>
      <p className="mt-5 text-base text-muted" role="status">{pluralize(list.length, 'student')}</p>
      {list.length === 0 ? (
        <EmptyState title="Nobody matches that" description="Try another name, or show all courses." />
      ) : (
        <table className="mt-2 w-full text-left text-base">
          <thead>
            <tr className="border-b border-line text-[15px] text-muted [&>th]:py-2.5 [&>th]:pr-5 [&>th]:font-medium">
              <th scope="col">Student</th>
              <th scope="col" className="hidden md:table-cell">Course</th>
              <th scope="col" className="hidden lg:table-cell">Teaches</th>
              <th scope="col" className="hidden sm:table-cell">Rating</th>
              <th scope="col" className="hidden xl:table-cell">Joined</th>
              <th scope="col" className="hidden sm:table-cell">Active</th>
              <th scope="col" className="!pr-0 text-right">XP</th>
            </tr>
          </thead>
          <tbody>
            {list.map((s) => (
              <tr key={s.uid} className="border-b border-line align-top [&>*]:py-3.5 [&>*]:pr-5">
                <th scope="row" className="font-normal">
                  <span className="flex items-start gap-3">
                    <Avatar name={s.fullName} uid={s.uid} avatarId={s.avatar} size="md" />
                    <span className="min-w-0">
                      <span className="text-lg font-bold leading-snug [overflow-wrap:anywhere]">{s.fullName}</span>
                      {s.isDemo && <Pill className="ml-2">Sample</Pill>}
                      <span className="block leading-snug text-muted"><Email>{s.email}</Email></span>
                      <span className="block leading-snug text-muted md:hidden">{shortCourse(s.course)}</span>
                    </span>
                  </span>
                </th>
                <td className="hidden max-w-[13rem] leading-snug md:table-cell">{shortCourse(s.course)}<span className="block text-muted">{String(s.year || '').split('(')[0].trim().replace('Year', 'year')}</span></td>
                <td className="hidden max-w-[15rem] leading-snug lg:table-cell">{joinWords(s.skillsToTeach || []) || <span className="text-muted">Nothing yet</span>}</td>
                <td className="hidden whitespace-nowrap sm:table-cell">
                  {s.rating ? <span className="inline-flex items-center gap-1.5"><Star size={17} className="fill-ink" aria-hidden="true" /> <span className="font-semibold tabular-nums">{s.rating.average.toFixed(1)}</span> <span className="text-muted">({s.rating.count})</span></span> : <span className="text-muted">None</span>}
                </td>
                <td className="hidden whitespace-nowrap xl:table-cell">{day(s.createdAt) || <span className="text-muted">Unknown</span>}</td>
                <td className="hidden whitespace-nowrap sm:table-cell">{s.lastActiveAt ? timeAgo(s.lastActiveAt) : <span className="text-muted">Unknown</span>}</td>
                <td className="whitespace-nowrap !pr-0 text-right"><span className="text-lg font-bold tabular-nums">{s.xp}</span><span className="block leading-snug text-muted">{s.levelInfo.name}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default AdminStudents;
