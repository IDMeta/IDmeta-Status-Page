import { useState } from "react";
import { RowTabs, RowTabsContent, RowTabsList, RowTabsTrigger } from "@/components/rowtabs";
import VerificationStatus from "@/components/VerificationStatus";
import IncidentHistory from "@/components/IncidentHistory";

const TABS_CONFIG = [
  { id: "apiStatus", label: "API Status" },
  { id: "incidentHistory", label: "Incident History" },
];

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState(TABS_CONFIG[0].id);

  return (
    <RowTabs value={activeTab} onValueChange={setActiveTab} className="w-full">
      <RowTabsList className="h-auto flex w-full space-x-1 md:space-x-2 bg-slate-200 p-1 rounded-lg mb-0">
        {TABS_CONFIG.map((tab) => (
          <RowTabsTrigger
            key={tab.id}
            value={tab.id}
            className="flex-1 text-center px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-900 focus:ring-offset-1 data-[state=active]:shadow-sm data-[state=active]:bg-white data-[state=active]:text-blue-950 data-[state=inactive]:text-slate-600 data-[state=inactive]:hover:bg-slate-200 data-[state=inactive]:hover:text-slate-800 rounded-md transition-colors duration-150 break-words whitespace-normal"
          >
            {tab.label}
          </RowTabsTrigger>
        ))}
      </RowTabsList>

          <RowTabsContent value="apiStatus" className="mt-6">
              <VerificationStatus />
          </RowTabsContent>
          <RowTabsContent value="incidentHistory" className="mt-6">
              <IncidentHistory />
          </RowTabsContent>

      <RowTabsContent value="incidentHistory" className="mt-6">
        <p className="text-ink-muted"></p>
      </RowTabsContent>
    </RowTabs>
  );
}