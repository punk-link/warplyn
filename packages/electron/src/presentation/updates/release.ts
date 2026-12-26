


export interface Release {
    tag_name: string;
    name?: string;
    body?: string;
    html_url: string;
    prerelease: boolean;
    draft: boolean;
    assets: { name: string }[];
}
