import { PROJECTS } from "@/config/projects";
import SignUpForm from "./SignUpForm";

export default function SignUpPage() {
    const projects = Object.values(PROJECTS).map(({ id, name }) => ({ id, name }));
    return <SignUpForm projects={projects} />;
}
