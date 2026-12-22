// Sample list for now. Later this comes from GET /api/status
const verifications = [
  { code: "LTO", name: "LTO verification", description: "Land Transportation Office · Driver’s license", status: "operational" },
  { code: "PRC", name: "PRC verification", description: "Professional Regulation Commission · Professional license", status: "operational" },
  { code: "PNP", name: "PNP verification", description: "Philippine National Police · Police clearance", status: "operational" },
  { code: "NBI", name: "NBI verification", description: "National Bureau of Investigation · NBI clearance", status: "operational" },
  { code: "SSS", name: "SSS verification", description: "Social Security System · SS number", status: "operational" },
  { code: "TIN", name: "BIR TIN verification", description: "Bureau of Internal Revenue · Tax Identification Number", status: "outage" },
  { code: "DTI", name: "DTI Business Name verification", description: "Department of Trade and Industry · Business name", status: "operational" },
];

export default function VerificationStatus() {
  return (
    <section className="rounded-2xl border border-line bg-surface shadow-card">
      <h2 className="border-b border-line-soft px-5 py-4 font-semibold text-primary-darker">
        Philippine government sources
      </h2>

      <ul>
        {verifications.map((v) => (
          <li key={v.code} className="flex items-center gap-4 border-t border-line-soft px-5 py-4 first:border-t-0">

            <div className="flex-1">
              <p className="font-medium text-ink">{v.name}</p>
            </div>

            {v.status === "operational" ? (
              <span className="rounded-full border border-ok-line bg-ok-soft px-2.5 py-1 text-[13px] font-medium text-ok">
                Operational
              </span>
            ) : (
              <span className="rounded-full border border-bad-line bg-bad-soft px-2.5 py-1 text-[13px] font-semibold text-bad">
                Outage
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}