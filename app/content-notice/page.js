import LegalPage from '../../components/LegalPage';

export const metadata = { title: 'Content & Copyright Notice — The Trailblazers' };

export default function ContentNotice() {
  return <LegalPage
    title="Content & Copyright Notice"
    intro="All works and teachings on this platform belong to their respective owners."
    sections={[
      ['Founder content', 'The books, writings, audio teachings, videos, course materials and brand assets of Oluwaferanmi Famawode are protected by copyright and may not be reproduced, distributed, or used commercially without prior written permission.'],
      ['Member access', 'Members are granted personal, non-transferable access for learning purposes. Where a download is made available by the founder, it is for the member\'s personal use only.'],
      ['Third-party platforms', 'Spotify and YouTube content is accessed through official embeds/links and remains subject to the terms of those platforms and the rights of the content owner.'],
      ['Reporting', 'For permissions or copyright concerns, contact: hello@thetrailblazers.com (replace with approved contact).'],
    ]}
  />;
}
