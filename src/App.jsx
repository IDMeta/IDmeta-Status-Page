import Header from "@/components/Header";
import Dashboard from "@/components/Dashboard";
import UnsubscribeDialog from "@/components/UnsubscribeDialog";

export default function App() {
  return (
    <>
     <Header />
      <main className="px-6 max-w-5xl mx-auto">
        <Dashboard />
      </main>
      <UnsubscribeDialog />
    </>
  );
}