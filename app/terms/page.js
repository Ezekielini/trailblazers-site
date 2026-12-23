import LegalPage from '../../components/LegalPage';

export const metadata = { title: 'Terms of Use — The Trailblazers' };

export default function Terms() {
  return <LegalPage
    title="Terms of Use"
    intro="Last updated: December 2026. Starter terms for founder/legal review before launch."
    sections={[
      ['1. Membership', 'The Trailblazers is a free, invitation-only learning community for people aged 16 and above. The founder may accept, decline, pause or revoke access in line with the community policy.'],
      ['2. The nature of the programme', 'The Trailblazers is a continuous learning journey. There is no graduation, no fixed end date, and no automatic expiry when you complete assigned materials. You may leave at any time.'],
      ['3. Your account', 'You are responsible for keeping your sign-in details confidential. You must provide accurate information and not misuse the platform or other members\' data.'],
      ['4. Content and intellectual property', 'All books, teachings, recordings, text, graphics and materials are owned by the founder or used with permission. You may access them for your personal learning only. You may not copy, redistribute, resell or publicly share member-only materials without written permission.'],
      ['5. Acceptable use', 'Do not attempt to access another member\'s account, bypass security, scrape content, or upload harmful/illegal material. The founder may suspend accounts that violate these terms.'],
      ['6. Reflections and submissions', 'You retain ownership of what you write, but you grant The Trailblazers permission to store and display it to you and (when you submit it for review) to the founder/admin for mentorship and feedback purposes.'],
      ['7. Third-party services', 'Teachings may link to or embed Spotify/YouTube. Those services are governed by their own terms and privacy policies.'],
      ['8. Changes', 'These terms may be updated. Material changes will be communicated through the platform or by email.'],
    ]}
    note="These terms are a draft structure and must be reviewed by qualified legal counsel before production launch."
  />;
}
