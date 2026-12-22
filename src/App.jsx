import Header from "@/components/Header";
import Dashboard from "@/components/Dashboard";

export default function App() {
  return (
    <>
     <Header />
      <main className="px-6 max-w-7xl mx-auto">
        <Dashboard />
      </main>
    </>
  );
}