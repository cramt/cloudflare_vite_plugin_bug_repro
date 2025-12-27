import type { Route } from "./+types/home";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Backend2 - React Router" },
    { name: "description", content: "React Router framework demo!" },
  ];
}

export default function Home() {
  return (
    <div>
      <h1>Backend2 - React Router Framework</h1>
      <p>Hello from React Router framework mode!</p>
      <p>Time: {new Date().toISOString()}</p>
    </div>
  );
}
