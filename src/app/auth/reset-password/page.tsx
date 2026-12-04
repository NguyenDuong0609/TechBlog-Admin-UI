import { PROJECTS } from "@/config/projects";
import ResetPasswordForm from "./ResetPasswordForm";

export default function ResetPasswordPage() {
    const projects = Object.values(PROJECTS).map(({ id, name }) => ({ id, name }));
    return <ResetPasswordForm projects={projects} />;
}
