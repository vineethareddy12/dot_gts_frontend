export const profileRequirementLabels = {
  education: 'Highest qualification', college: 'College or university', graduationYear: 'Graduation year',
  skills: 'Technical skills', experienceYears: 'Total experience', employer: 'Current or previous employer',
  location: 'Current location', linkedinUrl: 'LinkedIn profile', noticePeriodDays: 'Notice period / availability', githubUrl: 'GitHub profile', portfolioUrl: 'Portfolio URL', expectedSalaryAnnual: 'Expected annual salary (INR)',
} as const;
export type ProfileRequirementField = keyof typeof profileRequirementLabels;
export const documentLabels = {
  RESUME: 'Résumé / CV', CERTIFICATE: 'Other certificate', EDUCATIONAL_CERTIFICATE: 'Educational certificate',
  INTERNSHIP_CERTIFICATE: 'Internship certificate', EXPERIENCE_CERTIFICATE: 'Experience certificate',
  SUPPORTING_DOCUMENT: 'Other supporting document',
} as const;
export type DocumentKind = keyof typeof documentLabels;
export type SupportingDocumentKind = Exclude<DocumentKind,'RESUME'>;
export const profileRequirementFields = Object.keys(profileRequirementLabels) as ProfileRequirementField[];
export const mandatoryProfileFields: ProfileRequirementField[] = profileRequirementFields.filter(field=>field!=='githubUrl'&&field!=='portfolioUrl'&&field!=='expectedSalaryAnnual');
export const supportingDocumentKinds = (Object.keys(documentLabels) as DocumentKind[]).filter((kind):kind is SupportingDocumentKind=>kind!=='RESUME');
export interface ApplicationRequirements { profileFields: ProfileRequirementField[]; documentKinds: SupportingDocumentKind[] }
export const noAdditionalRequirements = ():ApplicationRequirements => ({profileFields:[...mandatoryProfileFields],documentKinds:[]});
export const requiredValuePresent = (value:unknown) => Array.isArray(value)
  ? value.some(item=>typeof item==='string'&&item.trim().length>0)
  : typeof value==='number' ? Number.isFinite(value) : typeof value==='string'&&value.trim().length>0;
export const documentRequirementMet = (kind:SupportingDocumentKind, values:DocumentKind[]) =>
  kind==='CERTIFICATE' ? values.some(value=>value==='CERTIFICATE'||value.endsWith('_CERTIFICATE')) : values.includes(kind);
