import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { TextAction } from "../../../src/ui/controls/text-action.js";


afterEach(cleanup);


it(
    "preserves link navigation and accessible labels without forwarding the link group",
    () => {
        render(<TextAction link={{ href: "https://example.com/help", target: "_blank", rel: "noreferrer", "aria-label": "Help" }}>Read more</TextAction>);
        const link = screen.getByRole("link", { name: "Help" });
        expect(link.getAttribute("href")).toBe("https://example.com/help");
        expect(link.getAttribute("target")).toBe("_blank");
        expect(link.getAttribute("rel")).toBe("noreferrer");
        expect(link.getAttribute("link")).toBeNull();
    }
);


it(
    "preserves button events and disabled behavior without forwarding the action group",
    async () => {
        const onClick = vi.fn();
        const user = userEvent.setup();
        const view = render(<TextAction as="button" action={{ type: "button", onClick }}>Recover</TextAction>);
        const button = screen.getByRole("button", { name: "Recover" });
        await user.click(button);
        expect(onClick).toHaveBeenCalledTimes(1);
        expect(button.getAttribute("type")).toBe("button");
        expect(button.getAttribute("action")).toBeNull();
        view.rerender(<TextAction as="button" action={{ type: "button", onClick, disabled: true }}>Recover</TextAction>);
        await user.click(button);
        expect(onClick).toHaveBeenCalledTimes(1);
    }
);
