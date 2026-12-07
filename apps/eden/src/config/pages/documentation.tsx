import type { Page } from "@dans-framework/pages";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActions from "@mui/material/CardActions";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";

const github = "https://github.com/EOSC-EDEN";

interface DocLink {
  label: string;
  href: string;
}

interface Component {
  name: string;
  description: string;
  repository: string;
  links: DocLink[];
  pending?: string;
}

const components: Component[] = [
  {
    name: "EDEN Registry",
    description:
      "Find repositories and services for long-term preservation, and how the registry collects and shows them.",
    repository: "wp2-registry-kb",
    links: [{ label: "Documentation", href: "https://eosc-eden.github.io/wp2-registry-kb/" }],
  },
  {
    name: "Repository Harvester",
    description: "Collects repository attributes from registries and FAIRiCat linksets.",
    repository: "wp2-repo-harvester",
    links: [{ label: "Application", href: "https://eden-harvester.vm.fedcloud.eu/" }],
    pending: "Documentation planned",
  },
  {
    name: "Fuseki to Elastic Exporter",
    description: "Indexes the registry knowledge graph in Elasticsearch for the search.",
    repository: "wp2-fuseki-to-elastic-exporter",
    links: [
      { label: "Documentation", href: "https://eosc-eden.github.io/wp2-fuseki-to-elastic-exporter/" },
    ],
  },
  {
    name: "Service Validator",
    description: "Checks the availability and compliance of repository service endpoints.",
    repository: "wp2-service-validator",
    links: [{ label: "Documentation", href: "https://eosc-eden.github.io/wp2-service-validator/" }],
  },
  {
    name: "Metadata Extraction Service",
    description: "Extracts technical metadata from files and maps it to metadata standards.",
    repository: "metadata-extraction-service",
    links: [
      { label: "Documentation", href: "https://eosc-eden.github.io/metadata-extraction-service/" },
    ],
  },
  {
    name: "Metadata Transformation Service",
    description: "Transforms metadata and information packages between formats and schemas.",
    repository: "metadata-transformation-service",
    links: [
      { label: "Documentation", href: "https://eosc-eden.github.io/metadata-transformation-service/" },
    ],
  },
  {
    name: "License Facade Service",
    description: "Lists licences and provides their machine-readable details.",
    repository: "license-facade-service",
    links: [{ label: "Documentation", href: "https://eosc-eden.github.io/license-facade-service/" }],
  },
  {
    name: "File Format Identification Service",
    description: "Identifies file formats and versions with several identification tools.",
    repository: "eden-ffis",
    links: [{ label: "API", href: "https://eden-ffis.vm.fedcloud.eu/docs" }],
  },
];

const content = (
  <>
    <Typography sx={{ mb: 3 }}>
      Documentation for the EOSC EDEN services and tools. The source code is in the{" "}
      <Link href={github}>EOSC EDEN GitHub organisation</Link>.
    </Typography>
    <Box
      sx={{
        display: "grid",
        gap: 2,
        gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: "1fr 1fr 1fr" },
      }}
    >
      {components.map((component) => (
        <Card key={component.name} variant="outlined" sx={{ display: "flex", flexDirection: "column" }}>
          <CardContent sx={{ flexGrow: 1 }}>
            <Typography variant="h6" component="h2" gutterBottom>
              {component.name}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {component.description}
            </Typography>
            {component.pending && <Chip label={component.pending} size="small" sx={{ mt: 1.5 }} />}
          </CardContent>
          <CardActions sx={{ flexWrap: "wrap", gap: 1 }}>
            {component.links.map((link) => (
              <Button key={link.href} href={link.href} size="small" variant="contained" disableElevation>
                {link.label}
              </Button>
            ))}
            <Button href={`${github}/${component.repository}`} size="small">
              GitHub
            </Button>
          </CardActions>
        </Card>
      ))}
    </Box>
  </>
);

const page: Page = {
  id: "documentation",
  name: "Documentation",
  slug: "/documentation",
  template: "generic",
  inMenu: true,
  menuTitle: {
    en: "Documentation",
    nl: "Documentatie",
  },
  content,
};

export default page;
