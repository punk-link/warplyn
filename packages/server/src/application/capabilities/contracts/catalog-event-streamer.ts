export interface CatalogEventStreamer<Request, Event> {
    stream(request: Request, signal: AbortSignal): AsyncIterable<Event>;
    streamStaged(request: Request, signal: AbortSignal): AsyncIterable<Event>;
}
