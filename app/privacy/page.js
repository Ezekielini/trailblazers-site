import LegalPage from '../../components/LegalPage';

export const metadata = { title: 'Privacy Notice — The Trailblazers' };

export default function Privacy() {
  return <LegalPage
    title="Privacy Notice"
    intro="Last updated: December 2026. This is a starter notice for review and approval by the founder and appropriate legal counsel before launch."
    sections={[
      ['1. Who we are', 'The Trailblazers is a founder-led mentorship and learning community led by Oluwaferanmi Famawode. Contact: hello@thetrailblazers.com (replace with approved contact).'],
      ['2. What we collect', 'We collect only what is needed to operate the platform: name, email, age range (to confirm 16+ eligibility), invitation/application responses, account details, learning progress, reflections/assignments you submit, and technical logs needed for security.'],
      ['3. Why we collect it', 'To review invitation requests, create and secure your account, provide learning content, track your own progress, allow founder feedback, send service communications, and keep the platform safe.'],
      ['4. Who can access your data', 'You can access your own account data. The founder/authorised admins can access member records needed to run the programme. Private reflections are not shown to other members by default. We do not sell personal data.'],
      ['5. Storage and security', 'Data is stored in a managed database with row-level access controls, encrypted transport (HTTPS), and restricted admin access. Member-only files use private storage and signed access.'],
      ['6. Retention and your choices', 'We keep data for as long as needed to operate your membership. You may request access, correction, or account closure/deletion by contacting the founder/team.'],
      ['7. Cookies and communications', 'We use essential cookies/session data for sign-in and security. Any analytics or marketing cookies will be disclosed and configured appropriately before launch.'],
      ['8. Children and age', 'The platform is intended for people aged 16 and above. If a minor joins, appropriate consent/safeguarding requirements must be confirmed before launch.'],
    ]}
    note="This document must be reviewed by qualified legal counsel and updated with the founder's final contact and policy details."
  />;
}
