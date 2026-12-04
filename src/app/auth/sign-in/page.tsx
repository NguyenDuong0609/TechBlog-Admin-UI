import { PROJECTS } from "@/config/projects";
import SignInForm from "./SignInForm";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function SignInPage() {
    if (await getSession()) redirect("/admin/dashboard");

    const projects = Object.values(PROJECTS).map(({ id, name }) => ({ id, name }));
    return <SignInForm projects={projects} />;
}
