
import { can, SCOPES, type Scope } from "./permissions";
import type { AuthUser } from "./users";

export interface NavItem {
  label: string;
  href: string;
  /** false = page not built yet: rendered disabled with a "Soon" tag. */
  ready: boolean;
  children?: NavItem[];
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

const portfolio = (
  label: string,
  scope: Scope,
  href: string,
): NavItem => ({
  label,
  href,
  ready: false,
});

export function buildNav(user: AuthUser): NavSection[] {
  const view = (scope: Scope) => can(user, scope, "view");
  const owner = user.role === "owner";

  const sections: NavSection[] = [
    {
      title: "",
      items: [
        {
          label: "Overview",
          href: "/dashboard",
          ready: true,
        },
      ],
    },
  ];

  const videoScopes: [Scope, string][] = [
    ["video-ai", "AI-Generated Videos"],
    ["video-stop-motion", "Stop-Motion Videos"],
    ["video-marketing", "Marketing Content Videos"],
    ["video-saas", "SaaS Videos"],
    ["video-motion-graphics", "Motion Graphics"],
  ];

  const videoChildren = videoScopes
    .filter(([scope]) => view(scope))
    .map(([scope, label]) =>
      portfolio(label, scope, `/dashboard/projects/${scope}`),
    );

  const items: NavItem[] = [];

  const anyPortfolio = (Object.keys(SCOPES) as Scope[]).some(
    (scope) =>
      SCOPES[scope].group === "portfolio" && view(scope),
  );

  if (anyPortfolio) {
    items.push({
      label: "All Projects",
      href: "/dashboard/projects",
      ready: true,
    });
  }

  const single: [Scope, string][] = [
    ["product-design", "Product Design"],
    ["graphic-design", "Graphic Design"],
    ["ui-ux", "UI/UX Design"],
    ["web-development", "Web Development"],
    ["marketing", "Marketing"],
  ];

  for (const [scope, label] of single) {
    if (view(scope)) {
      items.push(
        portfolio(
          label,
          scope,
          `/dashboard/projects/${scope}`,
        ),
      );
    }
  }

  if (videoChildren.length) {
    items.push({
      label: "Video Generation",
      href: "/dashboard/projects/video",
      ready: false,
      children: videoChildren,
    });
  }

  if (view("photography")) {
    items.push(
      portfolio(
        "Photography",
        "photography",
        "/dashboard/projects/photography",
      ),
    );
  }

  if (items.length) {
    sections.push({
      title: "Portfolio",
      items,
    });
  }

  if (view("clients")) {
    const clients: NavItem[] = [
      {
        label: "All Clients",
        href: "/dashboard/clients",
        ready: false,
      },
    ];

    if (can(user, "clients", "create")) {
      clients.push({
        label: "Add Client",
        href: "/dashboard/clients/new",
        ready: false,
      });
    }

    if (can(user, "clients", "edit")) {
      clients.push({
        label: "Client Strip",
        href: "/dashboard/clients/strip",
        ready: false,
      });
    }

    sections.push({
      title: "Clients",
      items: clients,
    });
  }

  if (view("media")) {
    sections.push({
      title: "Media Library",
      items: [
        "Images",
        "Videos",
        "PDFs",
        "Project Covers",
        "Logos",
      ].map((label) => ({
        label,
        href: `/dashboard/media/${label
          .toLowerCase()
          .replace(/\s+/g, "-")}`,
        ready: false,
      })),
    });
  }

  if (owner) {
    sections.push({
      title: "User Management",
      items: [
        {
          label: "Managers & Permissions",
          href: "/dashboard/managers",
          ready: true,
        },
      ],
    });

    sections.push({
      title: "Activity",
      items: [
        {
          label: "Activity Log",
          href: "/dashboard/activity",
          ready: false,
        },
      ],
    });
  }

  const settings: NavItem[] = [];

  if (owner) {
    settings.push({
      label: "Dashboard Settings",
      href: "/dashboard/settings",
      ready: false,
    });
  }

  settings.push({
    label: "Account Settings",
    href: "/dashboard/account",
    ready: true,
  });

  sections.push({
    title: "Settings",
    items: settings,
  });

  return sections;
}
