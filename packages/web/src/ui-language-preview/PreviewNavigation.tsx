import { useIntl } from "react-intl";
import { Drawer } from "../ui/primitives.js";


export function PreviewNavigation() {
    const intl = useIntl();

    return <Drawer className="rounded-panel p-4">
        <p className="mb-4 font-semibold text-brand">Warplyn</p>
        <nav aria-label={intl.formatMessage({ id: "preview.previewNavigation" })} className="grid gap-1 text-sm">
            <a className="rounded-control px-3 py-2 text-muted hover:bg-brand-soft" href="#workspace">
                {intl.formatMessage({ id: "preview.workspace" })}
            </a>
            <a
                className="rounded-control bg-brand-soft px-3 py-2 font-semibold text-brand"
                href="#controls"
                aria-current="page"
            >
                {intl.formatMessage({ id: "preview.controls" })}
            </a>
            <a className="rounded-control px-3 py-2 text-muted hover:bg-brand-soft" href="#feedback">
                {intl.formatMessage({ id: "preview.feedback" })}
            </a>
        </nav>
    </Drawer>;
}

