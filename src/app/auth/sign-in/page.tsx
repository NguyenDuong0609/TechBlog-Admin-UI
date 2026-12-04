import {
    getProjectHome,
    PROJECT_LIST,
} from "@/config/projects";
import SignInForm from "./SignInForm";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { getProjectModules } from "@/lib/server/project-modules";

export default async function SignInPage() {
    const session = await getSession();
    if (session) {
        const modules = await getProjectModules(session.projectId);
        const home = getProjectHome(session.projectId, modules);
        if (home) redirect(home);
    }

    return <SignInForm projects={PROJECT_LIST} />;
}
