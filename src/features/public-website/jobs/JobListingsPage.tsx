'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  Search,
  MapPin,
  Clock,
  Calendar,
  RotateCcw,
  CheckCircle,
  XCircle,
  ChevronRight,
  ExternalLink
} from 'lucide-react';
import { usePublicJobs, usePublicJobFacets } from './services/usePublicJobs';
import { PUBLIC_JOB_PAGE_SIZE } from './services/publicJobs.service';
import { JOB_APPLICATION_FORM_URL } from '../../../config/integrations';
import PageSEO from '../../../components/common/PageSEO';
import ScrollReveal from '../../../components/motion/ScrollReveal';

export default function JobListingsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [modeFilter, setModeFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const facets = usePublicJobFacets();
  const { jobs, pagination, status, retry } = usePublicJobs({
    page: currentPage,
    pageSize: PUBLIC_JOB_PAGE_SIZE,
    q: searchTerm.trim(),
    department: departmentFilter.trim(),
    employmentType: typeFilter.trim(),
    workMode: modeFilter,
    location: locationFilter.trim(),
  });
  const totalPages = pagination?.totalPages ?? 0;
  const total = pagination?.total ?? 0;
  const limit = pagination?.pageSize ?? PUBLIC_JOB_PAGE_SIZE;
  const hasActiveFilters = Boolean(searchTerm.trim() || departmentFilter.trim() || typeFilter.trim() ||
    modeFilter || locationFilter.trim());

  // If the last matching jobs were closed while browsing, return to a valid page.
  useEffect(() => {
    if (status === 'ready' && currentPage > Math.max(totalPages, 1)) {
      setCurrentPage(Math.max(totalPages, 1));
    }
  }, [currentPage, status, totalPages]);

  const resetFilters = () => {
    setSearchTerm('');
    setDepartmentFilter('');
    setTypeFilter('');
    setModeFilter('');
    setLocationFilter('');
    setCurrentPage(1);
  };

  return (
    <div className="w-full overflow-hidden">
      <PageSEO
        title="Open Software Engineering Job Listings"
        description="Search active software engineering vacancies at GTSInfo Bengaluru. Explore roles in Full Stack Development, Cloud DevOps, Quality Automation, and internships."
        canonicalPath="/jobs"
      />

      {/* 1. Page Header */}
      <section className="bg-navy-950 text-white pt-32 pb-20 lg:pt-36 lg:pb-24 relative overflow-hidden border-b border-navy-800">
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          <div className="absolute top-0 right-1/4 w-[480px] h-[480px] bg-primary/20 rounded-full blur-[140px] animate-glow-pulse" />
          <div className="absolute bottom-0 left-10 w-[380px] h-[380px] bg-cyan-accent/15 rounded-full blur-[120px]" />

          <div
            className="absolute inset-0 opacity-[0.05]"
            style={{
              backgroundImage: `radial-gradient(circle at 1px 1px, #FFFFFF 1px, transparent 0)`,
              backgroundSize: '40px 40px'
            }}
          />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-3xl">
            <ScrollReveal variant="fade-up">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-navy-900 text-cyan-accent text-xs font-bold uppercase tracking-widest mb-6 border border-cyan-accent/25">
                <Briefcase className="w-3.5 h-3.5" />
                <span>JOB DISCOVERY PORTAL</span>
              </div>
            </ScrollReveal>

            <ScrollReveal variant="fade-up" delay={100}>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white mb-6 leading-tight">
                Explore Available Vacancies.{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-300 via-primary to-cyan-accent block sm:inline">
                  Find Your Next Role.
                </span>
              </h1>
            </ScrollReveal>

            <ScrollReveal variant="fade-up" delay={200}>
              <p className="text-lg sm:text-xl text-slate-300 leading-relaxed font-normal">
                Filter open engineering, architecture, and technology roles. Apply directly or review role requirements.
              </p>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 2. Search & Filter Bar */}
      <section className="py-16 lg:py-20 bg-white text-brandText-primary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* Filter Panel */}
          <ScrollReveal variant="fade-up">
            <div className="bg-softblue-50/80 p-6 sm:p-8 rounded-3xl border border-brandBorder shadow-subtle mb-12">
              {/* Search Keyword Input */}
              <div className="relative mb-6">
                <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  aria-label="Search jobs by title or skill"
                  maxLength={150}
                  placeholder="Search by role title or skill (e.g. React, Node, Cloud, Quality, Intern)..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-12 pr-4 py-3.5 bg-white border border-brandBorder rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-xs"
                />
              </div>

              {/* Filter controls: bounded suggestions never restrict the searchable values. */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {([
                  { key: 'department', label: 'Department', options: facets?.departments, value: departmentFilter, setValue: setDepartmentFilter },
                  { key: 'type', label: 'Employment Type', options: facets?.employmentTypes, value: typeFilter, setValue: setTypeFilter },
                  { key: 'location', label: 'Location', options: facets?.locations, value: locationFilter, setValue: setLocationFilter },
                ]).map(({ key, label, options, value, setValue }) => (
                  <div key={key}>
                    <label htmlFor={`public-job-${key}`} className="block text-xs font-bold uppercase tracking-wider text-brandText-secondary mb-1.5">
                      {label}
                    </label>
                    <input
                      id={`public-job-${key}`}
                      type="text"
                      list={`public-job-${key}-options`}
                      placeholder="All"
                      maxLength={150}
                      value={value}
                      onChange={(e) => { setValue(e.target.value); setCurrentPage(1); }}
                      className="w-full px-3.5 py-2.5 bg-white border border-brandBorder rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary text-brandText-primary"
                    />
                    <datalist id={`public-job-${key}-options`}>
                      {(options ?? []).map((option) => <option key={option} value={option} />)}
                    </datalist>
                  </div>
                ))}
                <div>
                  <label htmlFor="public-job-mode" className="block text-xs font-bold uppercase tracking-wider text-brandText-secondary mb-1.5">
                    Work Mode
                  </label>
                  <select
                    id="public-job-mode"
                    value={modeFilter}
                    onChange={(e) => { setModeFilter(e.target.value); setCurrentPage(1); }}
                    className="w-full px-3.5 py-2.5 bg-white border border-brandBorder rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary text-brandText-primary"
                  >
                    <option value="">All</option>
                    {['Hybrid', 'On-site', 'Remote'].map((mode) => <option key={mode} value={mode}>{mode}</option>)}
                  </select>
                </div>
              </div>

              {/* Filter Reset Button */}
              <div className="mt-5 pt-4 border-t border-brandBorder/80 flex items-center justify-between">
                <span className="text-xs text-brandText-secondary font-medium" role="status">
                  {status === "ready" && (total > 0 && jobs.length > 0
                    ? <>Showing <strong>{(currentPage - 1) * limit + 1}–{(currentPage - 1) * limit + jobs.length}</strong> of <strong>{total}</strong> matching vacancies</>
                    : total === 0 ? "0 matching vacancies" : null)}
                </span>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:text-electric transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset All Filters</span>
                </button>
              </div>
            </div>
          </ScrollReveal>

          {/* 3. Job Cards Grid */}
          {status === "loading" ? <p role="status">Loading vacancies…</p> : status === "error" ? <div role="alert">Couldn’t load vacancies. <button type="button" onClick={retry} className="underline">Try again</button></div> : jobs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 mb-12">
              {jobs.map((job, idx) => {
                const isOpen = job.status === 'open';

                return (
                  <ScrollReveal key={job.id} variant="fade-up" delay={idx * 80}>
                    <div className="group h-full rounded-2xl p-7 bg-white border border-brandBorder transition-all duration-300 hover:border-primary hover:shadow-card hover:translate-y-[-4px] flex flex-col justify-between">
                      <div>
                        {/* Top Badges */}
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-xs font-bold px-2.5 py-1 rounded bg-softblue-100 text-primary border border-softblue-200">
                            {job.department}
                          </span>

                          {isOpen ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle className="w-3 h-3" />
                              <span>Active</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                              <XCircle className="w-3 h-3" />
                              <span>Closed</span>
                            </span>
                          )}
                        </div>

                        {/* Title */}
                        <h3 className="text-lg font-bold text-brandText-primary mb-2 group-hover:text-primary transition-colors">
                          {job.title}
                        </h3>

                        {/* Summary */}
                        <p className="text-xs text-brandText-secondary mb-5 line-clamp-3 leading-relaxed">
                          {job.summary}
                        </p>

                        {/* Key Info */}
                        <div className="space-y-2 mb-5 text-xs text-slate-600 font-medium">
                          <div className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                            <span>{job.location} ({job.workMode})</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                            <span>Experience: {job.experience}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                            <span>Deadline: {job.deadline ?? 'Not specified'}</span>
                          </div>
                        </div>

                        {/* Required Technical Skills */}
                        <div className="flex flex-wrap gap-1.5 mb-6">
                          {job.technicalSkills.slice(0, 3).map((skill, sIdx) => (
                            <span
                              key={sIdx}
                              className="text-[10px] font-mono px-2 py-0.5 rounded bg-softblue-50 text-slate-600 border border-softblue-200"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="pt-4 border-t border-brandBorder flex items-center justify-between gap-2">
                        <Link
                          href={`/jobs/${job.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-primary transition-colors"
                        >
                          <span>View Details</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                        <a
                          href={JOB_APPLICATION_FORM_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-primary hover:bg-primary-hover text-white transition-all shadow-xs"
                        >
                          <span>Apply on external form</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          ) : (
            /* No Results Empty State */
            <div className="text-center py-16 px-4 bg-softblue-50 rounded-3xl border border-brandBorder max-w-xl mx-auto">
              <Search className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="text-lg font-bold text-brandText-primary">No Matching Vacancies Found</h3>
              <p className="text-xs text-brandText-secondary mt-1 max-w-sm mx-auto">
                {hasActiveFilters ? 'Try clearing a filter or searching for another keyword.' : 'No vacancies are open right now. Please check back later.'}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-white border border-brandBorder text-brandText-primary hover:bg-softblue-100 shadow-xs transition-all cursor-pointer"
                >
                  Clear All Filters
                </button>

              </div>
            </div>
          )}

          {/* 4. Pagination */}
          {status === 'ready' && totalPages > 1 && (
            <nav aria-label="Job listings pagination" className="flex flex-wrap items-center justify-center gap-3 pt-8">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((page) => Math.max(page - 1, 1))}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-white border border-brandBorder hover:bg-softblue-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <span className="text-xs font-medium text-brandText-secondary">Page {currentPage} of {totalPages}</span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((page) => Math.min(page + 1, totalPages))}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-white border border-brandBorder hover:bg-softblue-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </nav>
          )}

        </div>
      </section>

    </div>
  );
}
