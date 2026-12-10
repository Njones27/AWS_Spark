import { TopBar } from '../components/Chrome';
import { href } from '../router';

/**
 * The privacy notice. It is a legal text, so it stays in English (like the style guide) until a translation has been
 * checked by a person. Keep it in step with what the app and the API really do: docs/aws/CONTRACT.md for what the API
 * stores, infra/stack/api-stack.ts for the access-log fields, and infra/config/app-config-prod.json for log retention.
 * Change UPDATED whenever the text changes.
 */
const UPDATED = 'December 10, 2026';
const REPO = 'https://github.com/Njones27/AWS_Spark';

export function Privacy() {
  return (
    <div className="screen legal-screen">
      <TopBar back={{ href: href.home, label: 'Home' }} title="Privacy" hideBand />
      <main className="legal-main">
        <p className="legal-updated">Last updated {UPDATED}</p>

        <section aria-labelledby="pv-short">
          <h2 id="pv-short">The short version</h2>
          <p>
            Spark: Cloud Builders is a free game that teaches students how cloud services fit together. It is built for
            students in kindergarten through college, so it is made to work without knowing who you are.
          </p>
          <ul>
            <li>Spark never asks for your name, email, age, school, address, phone number or photo.</li>
            <li>There are no accounts, no ads, no analytics, no tracking pixels and no cookies.</li>
            <li>Nothing about you is sold, rented or shared with advertisers.</li>
            <li>You can remove the progress Spark keeps at any time, right from the game.</li>
          </ul>
        </section>

        <section aria-labelledby="pv-device">
          <h2 id="pv-device">What stays on your computer</h2>
          <p>
            Spark remembers your progress and settings in your browser’s own storage on this device. That includes the
            grade level you picked, the levels you finished, your Playground design, and your theme and language. This
            never leaves your device by itself, and clearing your browser’s site data erases it.
          </p>
        </section>

        <section aria-labelledby="pv-server">
          <h2 id="pv-server">What Spark keeps on its server</h2>
          <p>
            When you finish a level or save a design, Spark makes a <strong>Builder Key</strong>, a few random words
            that let you pick up your progress on another computer. With that key, Spark’s server keeps your grade
            level, which levels you finished and your Playground design. The key is not linked to who you are, and
            Spark stores only a scrambled form of it.
          </p>
          <p>
            This progress is deleted automatically after two years without use. You can delete it sooner by opening
            Builder Key and choosing “Remove my progress from Spark.”
          </p>
        </section>

        <section aria-labelledby="pv-share">
          <h2 id="pv-share">Share links</h2>
          <p>
            When you press Share in the Playground, Spark saves a copy of that design so a short link can open it.
            Anyone who has the link can see the design, including piece names, notes and goals you typed. Shared
            designs are deleted after two years. Please don’t type your name, school, address or other personal details
            into a design.
          </p>
        </section>

        <section aria-labelledby="pv-logs">
          <h2 id="pv-logs">Records that keep the site running</h2>
          <p>
            Like any website, Spark’s server writes short records of each request so problems and abuse can be spotted.
            They hold the time, which part of Spark was asked for and whether it worked. They do not hold your IP
            address or your Builder Key, and they are deleted after 30 days. Spark is hosted on Amazon Web Services in
            the United States.
          </p>
        </section>

        <section aria-labelledby="pv-kids">
          <h2 id="pv-kids">Children’s privacy</h2>
          <p>
            Spark is designed for children and does not knowingly collect personal information from anyone, including
            children under 13, as described by the Children’s Online Privacy Protection Act (COPPA). The Builder Key and
            the sign-in code your browser keeps are used only to save and restore your own progress, never to show ads
            or build a profile of you. If a parent, guardian or teacher thinks a child typed personal details into a
            shared design, contact us and we will delete it.
          </p>
        </section>

        <section aria-labelledby="pv-rights">
          <h2 id="pv-rights">Your choices</h2>
          <ul>
            <li>Remove your progress from Spark’s server from the Builder Key menu.</li>
            <li>Get a new Builder Key if someone else saw yours. The old key stops working.</li>
            <li>Clear your browser’s site data to erase what is saved on this device.</li>
            <li>Ask us to delete a shared design, or ask any question about this notice.</li>
          </ul>
        </section>

        <section aria-labelledby="pv-changes">
          <h2 id="pv-changes">Changes to this notice</h2>
          <p>
            If Spark ever starts keeping something new, this page will say so before it happens, and the date at the
            top will change.
          </p>
        </section>

        <section aria-labelledby="pv-contact">
          <h2 id="pv-contact">Who runs Spark and how to reach us</h2>
          <p>
            Spark: Cloud Builders is an independent teaching project. It is not made by, affiliated with or endorsed by
            Amazon Web Services. To ask a question or request a deletion, open an issue on{' '}
            <a href={`${REPO}/issues`} target="_blank" rel="noreferrer">
              Spark’s GitHub page
            </a>
            . Please don’t include personal details there, since issues are public.
          </p>
        </section>
      </main>
    </div>
  );
}
