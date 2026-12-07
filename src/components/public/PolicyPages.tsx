import type { FC, ReactNode } from 'react';
const DemoPage: FC<{ title: string; children: ReactNode }> = ({ title, children }) => (
  <main className="max-w-3xl mx-auto px-6 py-12 space-y-5">
    <h1 className="text-3xl font-bold">{title}</h1>
    <p className="font-semibold">Portfolio demonstration using fictional accounts and sample learning content.</p>
    {children}
  </main>
);
export const SafeguardingPage: FC = () => <DemoPage title="Safeguarding design demonstration">
  <p>This prototype demonstrates age-category checks, guardian relationships, learner access controls and content review. It is not a live safeguarding service, and no certification or independent compliance assessment is claimed.</p>
  <p>Use only the seeded demonstration accounts. Do not enter real pupil information or rely on this application to report an urgent concern.</p>
</DemoPage>;
export const PrivacyPage: FC = () => <DemoPage title="Demo privacy and storage">
  <p>Use fictional information only. The standard local app can save study, classroom, knowledge and governance snapshots as local JSON files; authentication accounts and sessions are held in memory.</p>
  <p>The disposable preview removes generated files on exit and starts without live AI credentials. Configuring external model services separately may send submitted text to those providers.</p>
  <p>This page explains the portfolio demo. It is not an operational privacy notice or evidence of a registered data controller.</p>
</DemoPage>;
export const TermsPage: FC = () => <DemoPage title="Demonstration scope">
  <p>Nila is an engineering prototype, not a live school service, qualified teacher, accredited assessment provider or source of guaranteed grades.</p>
  <p>Course labels and sample exercises illustrate intended workflows. They do not establish full curriculum coverage or endorsement by an examination board. The repository notice governs redistribution.</p>
</DemoPage>;
export const ContactPage: FC = () => <DemoPage title="About this portfolio demo">
  <p>This local demonstration does not provide a contact, support or emergency reporting service. Use the repository discussion or the author's public profile for project questions.</p>
</DemoPage>;
