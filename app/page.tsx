import {
  Button,
  Card,
  CardText,
  CardTitle,
  Container,
  Row,
  Col,
  TypeEcho,
} from "../components/Idea-React";

const links = [
  { href: "https://github.com/cloudflare/vinext", label: "ViNext" },
  { href: "https://developers.cloudflare.com/workers/", label: "Workers" },
];

const steps = [
  {
    title: "Develop",
    description: "Run the ViNext dev server locally.",
    command: "pnpm dev",
  },
  {
    title: "Build",
    description: "Create Worker-ready production output.",
    command: "pnpm build",
  },
  {
    title: "Deploy",
    description: "Ship the generated Worker with cf.",
    command: "pnpm deploy",
  },
];

export default function Home() {
  return (
    <Container className="py-5">
      <section className="mx-auto" style={{ maxWidth: "56rem" }}>
        <header className="mb-5">
          <p className="small text-uppercase fw-semibold text-primary mb-3">
            ViNext + Cloudflare Workers
          </p>
          <h1 className="display-5 fw-semibold lh-sm mb-3">
            Build Next.js-style apps with Vite and deploy them to the edge.
          </h1>
          <p className="lead text-body-secondary mb-0">
            This App Router project is wired for ViNext, Bootstrap, Idea React,
            and Cloudflare Workers.
          </p>
        </header>

        <Row className="g-4" md={3}>
          {steps.map(({ title, description, command }) => (
            <Col key={title}>
              <Card className="h-100" body>
                <CardTitle>{title}</CardTitle>
                <CardText>{description}</CardText>
                <TypeEcho text={command} />
              </Card>
            </Col>
          ))}
        </Row>

        <nav className="d-flex flex-wrap gap-2 mt-4">
          {links.map(({ href, label }) => (
            <Button
              variant="outline"
              theme="primary"
              href={href}
              key={href}
              rel="noreferrer"
              target="_blank"
            >
              {label}
            </Button>
          ))}
          <Button href="/api/hello" theme="primary" variant="solid">
            API route
          </Button>
        </nav>
      </section>
    </Container>
  );
}
