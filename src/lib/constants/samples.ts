import type { SampleClientRequest } from "@/types/brief";

export const SAMPLE_CLIENT_REQUESTS: SampleClientRequest[] = [
  {
    id: "fintech-portal",
    label: "Client Onboarding Portal",
    industry: "B2B FinTech",
    title: "Wealth Advisor Client Onboarding Portal",
    summary: "Slack & email notes with clear auth/compliance mentions, vague timeline, and missing custodian API details.",
    rawRequest: `Hi team,

We need a web portal for our wealth advisory clients to complete onboarding online instead of emailing PDFs back and forth.

Right now, new clients have to fill out KYC forms, upload two forms of ID, and sign an advisory agreement. Ideally they can log in, see their checklist, and save progress if they don't finish in one sitting. Our compliance officer also needs a view to review and approve or reject uploaded documents with notes.

We want it to feel modern and trustworthy, similar to Mercury or Stripe's dashboard. Mobile should work well because many clients open links on their phones.

Budget is around $25k-$35k and we'd love to launch before Q3 if possible. We use Salesforce for CRM and DocuSign for signatures, though we haven't decided if we're keeping DocuSign or switching. Let us know what you need from us to get started.`,
  },
  {
    id: "saas-analytics",
    label: "Logistics Fleet Dashboard",
    industry: "Supply Chain SaaS",
    title: "Real-Time Fleet Dispatch & Exception Dashboard",
    summary: "Transcript excerpt with specific role needs, ambiguous 'real-time' expectations, and missing data source specs.",
    rawRequest: `From discovery call with Ops Director (Tuesday):

"Our dispatchers are currently juggling three spreadsheets and a legacy GPS vendor portal. We want one unified dashboard where dispatchers can see active trucks, late deliveries, and driver check-ins.

Alerts are huge for us—if a shipment is delayed more than 30 minutes, someone needs to know immediately. Maybe email or SMS, or Slack? Not sure what the team prefers yet.

We also need weekly exportable reports for our enterprise clients showing on-time percentage. Eventually we'll want a customer-facing tracking link too, but maybe that's phase 2? Let's scope it so we can demo something to leadership in 6 weeks."`,
  },
  {
    id: "clinic-booking",
    label: "Multi-Location Clinic Booking",
    industry: "Healthcare",
    title: "Dental Group Patient Intake & Scheduling",
    summary: "Short founder email with high-level goals, unclear EHR integration, and missing HIPAA/insurance decisions.",
    rawRequest: `Hey! Looking to rebuild our 4-location dental practice website and add online booking. Patients should be able to pick a location, choose a service (cleaning, whitening, emergency), and book an open slot with a hygienist or dentist.

We need automated reminders so people stop missing appointments. Also want new patients to fill out medical history before arriving. We currently use Dentrix in two offices and Open Dental in the other two—not sure how hard it is to sync both. Need this live ASAP.`,
  },
];
