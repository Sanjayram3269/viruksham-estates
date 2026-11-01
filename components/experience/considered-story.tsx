import Link from "next/link";
import { Reveal } from "./reveal";
export function ConsideredStory() {
  return (
    <section className="bg-[#e9e1d4] px-5 py-20 sm:px-10 lg:px-20">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-2">
        <div className="self-start lg:sticky lg:top-32">
          <p className="editorial-kicker text-[#735b42]">Before the decision</p>
          <h2 className="display-serif mt-6 text-5xl leading-none text-[#182320] sm:text-6xl">
            Find the right place.
            <br />
            <em>Ask better questions.</em>
          </h2>
          <p className="mt-6 max-w-md leading-7 text-[#514f46]">
            A property decision deserves time and clear information. Begin with
            the things that will shape your daily life, then speak to our team
            about the details.
          </p>
          <Link
            href="/founder-journey"
            className="mt-8 inline-block border-b border-[#735b42] pb-2 text-sm font-semibold"
          >
            Explore the company journey ↗
          </Link>
        </div>
        <div className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 lg:flex-col lg:overflow-visible">
          {[
            {
              n: "01",
              title: "Understand the location",
              body: "Look at the neighbourhood in context. Ask the team for verified access, site and location information.",
            },
            {
              n: "02",
              title: "Look beyond the first impression",
              body: "Review the plan, the available documentation and the details that matter to your intended use.",
            },
            {
              n: "03",
              title: "Make the conversation specific",
              body: "Share the project that interests you, your questions and a convenient way for the team to respond.",
            },
          ].map((item) => (
            <Reveal
              key={item.n}
              className="min-w-[85%] snap-start border-t border-[#b9ac97] py-8 lg:min-w-0"
            >
              <span className="text-xs text-[#735b42]">
                {item.n} / A considered decision
              </span>
              <h3 className="display-serif mt-4 text-3xl text-[#182320]">
                {item.title}
              </h3>
              <p className="mt-4 max-w-md leading-7 text-[#514f46]">
                {item.body}
              </p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
