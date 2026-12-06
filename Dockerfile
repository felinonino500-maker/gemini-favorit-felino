FROM golang:1.27-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY main.go ./
COPY web ./web
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/gemini-neon-dashboard .

FROM alpine:3.22
RUN apk add --no-cache ca-certificates tzdata
WORKDIR /app
COPY --from=build /out/gemini-neon-dashboard ./gemini-neon-dashboard
COPY --from=build /src/web ./web
ENV PORT=3000
EXPOSE 3000
ENTRYPOINT ["/app/gemini-neon-dashboard"]
