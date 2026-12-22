import logo from "@/assets/idmeta-logo.png";
import SubscribeDialog from "@/components/SubscribeDialog";

export default function Header() {
    return (
        <header className="mx-auto max-w-5xl flex items-center justify-between px-6 py-12">
            <span>
                <img src={logo} alt="IDmeta" className="h-10 w-auto" />
            </span>

            <SubscribeDialog />
        </header>
    );
}