import type { EditorialArtifact } from "@skladno/shared";


export interface EditorialArtifactReader {
    listEditorialArtifacts(articleId: string): EditorialArtifact[];
    getEditorialArtifact(artifactId: string, articleId: string): EditorialArtifact | undefined;
}
