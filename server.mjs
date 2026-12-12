import http from "http"
import { getProblems } from "./data.mjs"

const HOST = "localhost"
const PORT = 8080

export const dateFormat = Intl.DateTimeFormat("zh-CN", {
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    second: "2-digit", hour12: false
})

export function log(...args) {
    if (typeof args[0] === "string") {
        console.log("[" + dateFormat.format(new Date()) + "] " + args[0], ...args.slice(1))
    } else {
        console.log("[" + dateFormat.format(new Date()) + "]", ...args)
    }
}

export function error(...args) {
    if (typeof args[0] === "string") {
        console.error("[" + dateFormat.format(new Date()) + "] " + args[0], ...args.slice(1))
    } else {
        console.error("[" + dateFormat.format(new Date()) + "]", ...args)
    }
}

function parseURL(req, res, url, method = "", onlyMethod = false) {
    const path = new URL(req.url, "http://" + HOST + ":" + PORT).pathname
    if (path !== "/" + url && path !== "/" + url + "/") return false
    if (method !== "" && req.method !== method) {
        if (onlyMethod) page(res, 405, "Method Not Allowed", "Method Not Allowed")
        return false
    }
    return true
}

async function readReq(req) {
    const chunks = []
    for await (const chunk of req) {
        chunks.push(chunk)
    }
    return Buffer.concat(chunks)
}

async function readReqJSON(req, res, force = false) {
    try {
        return JSON.parse((await readReq(req)).toString("utf8"))
    } catch (err) {
        if (force) page(res, 400, "Bad Request", "Bad Request")
        return undefined
    }
}

function page(res, statusCode, reason, body) {
    res.writeHead(statusCode, reason)
    res.end(body)
}

const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://" + HOST + ":" + PORT)
    const path = url.pathname

    try {
        if (path.startsWith("/api")) {
            if (parseURL(req, res, "api/problems", "POST", true)) {

                const reqBody = await readReqJSON(req, res, true)
                if (reqBody !== undefined) {
                    const pageIndex = parseInt(reqBody?.page ?? "0")
                    if (isNaN(pageIndex)) page(res, 400, "Bad Request", "Bad Request")
                    else {
                        const resJSON = getProblems(pageIndex)
                        const resBody = JSON.stringify(resJSON)
                        page(res, 200, { "Content-Type": "application/json; charset=utf-8",
                            "Content-length": Buffer.byteLength(resBody)}, resBody)
                    }
                }

            } else if (!res._headerSent) page(res, 404, "Not Found", "Not Found")
        } else if (!res._headerSent) page(res, 404, "Not Found", "Not Found")
    } catch (err) {
        page(res, 500, "Internal Server Error", "Internal Server Error")
        error(err.stack)
    }

    log(req.method, req.url, res.statusCode)
})

server.listen(PORT, HOST, () => {
    log("Listening on http://%s:%s/", HOST, PORT)
})
