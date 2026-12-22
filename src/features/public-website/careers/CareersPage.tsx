'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Briefcase, 
  MapPin, 
  Clock, 
  ArrowRight, 
  Users, 
  Code, 
  ChevronRight, 
  ExternalLink 
} from 'lucide-react';
import { usePublicJobs } from '../jobs/services/usePublicJobs';
import { COMPANY_AUTHENTIC_IMAGES } from '../../../data/companyGalleryData';
import { JOB_APPLICATION_FORM_URL } from '../../../config/integrations';
import ContactCTA from '../home/components/ContactCTA';
import PageSEO from '../../../components/common/PageSEO';
import ScrollReveal from '../../../components/motion/ScrollReveal';

export default function CareersPage() {
  const cultureImg = COMPANY_AUTHENTIC_IMAGES.careersCulture;
  const cultureSrc = cultureImg.src?.src || cultureImg.src;

  const { jobs: openJobs, status, retry } = usePublicJobs({ pageSize: 6 });

  const recruitmentSteps = [
    {
      step: "01",
      title: "Online Application",
      desc: "Explore current openings and submit your candidate profile with your contact details and resume."
    },
    {
      step: "02",
      title: "Technical Review",
      desc: "Our engineering leads evaluate qualifications, practical code samples, and architectural problem-solving."
    },
    {
      step: "03",
      title: "Architecture Discussions",
      desc: "Engage in structured system design discussions and pair-programming reviews at our Bengaluru facility or online."
    },
    {
      step: "04",
      title: "Formal Offer Issuance",
      desc: "The recruiting team contacts selected candidates with next steps and offer details."
    }
  ];

  return (
    <div className="w-full overflow-hidden">
      <PageSEO
        title="Careers & Engineering Opportunities in Bengaluru"
        description="Explore technology careers at GTSInfo in Bengaluru. Discover life at GTSInfo, modern office spaces, collaborative culture, and open software engineering roles."
        canonicalPath="/careers"
      />
      
      {/* 1. Careers Hero */}
      <section className="bg-navy-950 text-white pt-36 pb-20 lg:pt-44 lg:pb-24 relative overflow-hidden border-b border-navy-800">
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
                <span>CAREERS AT GTSINFO</span>
              </div>
            </ScrollReveal>

            <ScrollReveal variant="fade-up" delay={100}>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white mb-6 leading-tight">
                Build Your Career with{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-300 via-primary to-cyan-accent block sm:inline">
                  Engineering Discipline.
                </span>
              </h1>
            </ScrollReveal>

            <ScrollReveal variant="fade-up" delay={200}>
              <p className="text-lg sm:text-xl text-slate-300 leading-relaxed font-normal mb-8">
                Join our software engineering and technology teams in Bengaluru. Work on high-performance full-stack applications, distributed databases, and automated cloud systems.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                {status === 'ready' && openJobs.length > 0 && (
                <a
                  href={JOB_APPLICATION_FORM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider bg-primary hover:bg-electric text-white shadow-glow transition-all duration-300 hover:scale-[1.02]"
                >
                  <span>Apply on external form</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
                )}
                <Link
                  href="/jobs"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-xs sm:text-sm font-bold uppercase tracking-wider bg-white/10 hover:bg-white/20 border border-white/20 text-white transition-all duration-300"
                >
                  <span>Explore Openings</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* 2. Workplace Culture */}
      <section className="py-24 bg-white text-brandText-primary">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center mb-20">
            <div className="lg:col-span-6 space-y-6">
              <ScrollReveal variant="fade-up">
                <span className="text-xs font-bold uppercase tracking-wider text-primary px-3.5 py-1.5 bg-softblue-100 rounded-lg inline-block">
                  Culture &amp; Mentorship
                </span>
              </ScrollReveal>

              <ScrollReveal variant="fade-up" delay={100}>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-brandText-primary leading-tight">
                  An Environment Engineered for Technical Growth.
                </h2>
              </ScrollReveal>

              <ScrollReveal variant="fade-up" delay={200}>
                <p className="text-base text-brandText-secondary leading-relaxed">
                  At GTSInfo, we believe in giving developers and technology specialists the space, tools, and peer reviews needed to craft resilient software systems.
                </p>
              </ScrollReveal>
              
              <ScrollReveal variant="fade-up" delay={300}>
                <div className="space-y-3.5 pt-2">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-softblue-100 text-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Code className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-brandText-primary">Clean Architecture Focus</h4>
                      <p className="text-xs text-brandText-secondary mt-0.5">Maintainable code, modular components, and test-driven development.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-softblue-100 text-primary flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-brandText-primary">Collaborative Code Reviews</h4>
                      <p className="text-xs text-brandText-secondary mt-0.5">Constructive feedback, pair programming, and continuous technical mentoring.</p>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            </div>

            {/* Right: Licensed Recruitment Visual */}
            <div className="lg:col-span-6">
              <ScrollReveal variant="fade-left" delay={200}>
                <div className="relative rounded-2xl overflow-hidden border-2 border-brandBorder shadow-card bg-white group">
                  <div className="relative aspect-[16/11] overflow-hidden bg-slate-100">
                    <img
                      src={cultureSrc}
                      alt={cultureImg.alt}
                      className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-950/70 via-transparent to-transparent" />
                  </div>
                  <div className="p-4 bg-white border-t border-brandBorder">
                    <p className="text-xs font-bold text-primary uppercase tracking-wider">
                      {cultureImg.title}
                    </p>
                    <p className="text-xs text-brandText-secondary mt-0.5">
                      {cultureImg.caption}
                    </p>
                  </div>
                </div>
              </ScrollReveal>
            </div>
          </div>

          {/* 3. Transparent Recruitment Journey */}
          <div className="pt-8 border-t border-brandBorder">
            <div className="max-w-3xl mb-14">
              <span className="text-xs font-bold uppercase tracking-wider text-primary px-3 py-1 bg-softblue-100 rounded">
                The Journey
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-brandText-primary mt-3">
                Our Transparent Recruitment Process.
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {recruitmentSteps.map((step, idx) => (
                <ScrollReveal key={step.step} variant="fade-up" delay={idx * 100}>
                  <div className="p-6 rounded-2xl bg-softblue-50/70 border border-brandBorder h-full flex flex-col justify-between">
                    <div>
                      <span className="font-mono text-xl font-extrabold text-primary block mb-3">
                        {step.step}
                      </span>
                      <h3 className="text-base font-bold text-brandText-primary mb-2">
                        {step.title}
                      </h3>
                      <p className="text-xs text-brandText-secondary leading-relaxed">
                        {step.desc}
                      </p>
                      {step.step === "01" && status === "ready" && openJobs.length > 0 && (
                        <a
                          href={JOB_APPLICATION_FORM_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-primary hover:text-electric transition-colors"
                        >
                          <span>Open Application Form</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </ScrollReveal>
              ))}
            </div>
          </div>

        </div>
      </section>

      {/* 4. Open Vacancies Section */}
      <section className="py-24 bg-softblue-50/70 text-brandText-primary border-t border-brandBorder">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-primary px-3 py-1 bg-softblue-100 rounded">
                Open Positions
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-brandText-primary mt-3">
                Available Career Opportunities.
              </h2>
            </div>

            <Link
              href="/jobs"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-wider bg-primary hover:bg-primary-hover text-white transition-all shadow-sm"
            >
              <span>View All Vacancies &amp; Filters</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="col-span-full empty:hidden">{status === 'loading' && <p role="status">Loading open vacancies…</p>}
          {status === 'error' && <div role="alert">Couldn’t load open vacancies. <button type="button" onClick={retry} className="underline">Try again</button></div>}
          {status === 'ready' && openJobs.length === 0 && <p>No open vacancies right now.</p>}
          </div>{openJobs.map((job, idx) => (
              <ScrollReveal key={job.id} variant="fade-up" delay={idx * 80}>
                <div className="p-6 bg-white rounded-2xl border border-brandBorder shadow-subtle hover:border-primary hover:shadow-card transition-all flex flex-col justify-between h-full">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-softblue-100 text-primary">
                        {job.department}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">
                        {job.employmentType}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-brandText-primary mb-2">
                      {job.title}
                    </h3>
                    <p className="text-xs text-brandText-secondary mb-4 line-clamp-2">
                      {job.summary}
                    </p>

                    <div className="text-xs text-slate-600 space-y-1 mb-4 font-medium">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-primary" />
                        <span>{job.location} ({job.workMode})</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-primary" />
                        <span>Exp: {job.experience}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-brandBorder flex items-center justify-between gap-2">
                    <Link
                      href={`/jobs/${job.id}`}
                      className="text-xs font-semibold text-slate-600 hover:text-primary inline-flex items-center gap-1"
                    >
                      <span>Details</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                    <a
                      href={JOB_APPLICATION_FORM_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-bold text-white bg-primary hover:bg-primary-hover px-3 py-1.5 rounded-lg inline-flex items-center gap-1 shadow-xs transition-all"
                    >
                      <span>Apply on external form</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>

        </div>
      </section>

      {/* 5. Contact CTA */}
      <ContactCTA />

    </div>
  );
}
