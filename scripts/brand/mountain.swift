import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

// Usage: mountain <out.png> <size> "<viewBox>" "<points>"
// Draws the CAMP mountain (an SVG polygon: "x,y x,y …" inside "minX minY width height")
// in a light ink, centred on a dark rounded square, as a PNG of size × size pixels.
let args = CommandLine.arguments
guard args.count == 5, let size = Int(args[2]), size > 0 else {
  fputs("usage: mountain <out.png> <size> \"<viewBox>\" \"<points>\"\n", stderr)
  exit(2)
}

let box = args[3].split(separator: " ").compactMap { Double($0) }
let points = args[4].split(separator: " ").map { $0.split(separator: ",").compactMap { Double($0) } }
guard box.count == 4, box[2] > 0, box[3] > 0, points.count >= 3, points.allSatisfy({ $0.count == 2 }) else {
  fputs("bad viewBox or points\n", stderr)
  exit(2)
}

let BG: (CGFloat, CGFloat, CGFloat) = (0x1b / 255.0, 0x1b / 255.0, 0x1b / 255.0)
let FG: (CGFloat, CGFloat, CGFloat) = (0xf6 / 255.0, 0xf6 / 255.0, 0xf5 / 255.0)
/** Corner radius and mark width, as shares of the tile. */
let CORNER = 0.22, MARK_WIDTH = 0.7

let s = CGFloat(size)
let space = CGColorSpace(name: CGColorSpace.sRGB)!
let out = CGContext(data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0, space: space,
                    bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
out.setFillColor(red: BG.0, green: BG.1, blue: BG.2, alpha: 1)
out.addPath(CGPath(roundedRect: CGRect(x: 0, y: 0, width: s, height: s), cornerWidth: s * CORNER, cornerHeight: s * CORNER, transform: nil))
out.fillPath()

let scale = s * MARK_WIDTH / CGFloat(box[2])
let markH = CGFloat(box[3]) * scale
let originX = (s - s * MARK_WIDTH) / 2
let originY = (s - markH) / 2
// SVG y runs down, CoreGraphics y runs up: flip each point
let path = CGMutablePath()
for (i, p) in points.enumerated() {
  let pt = CGPoint(x: originX + CGFloat(p[0] - box[0]) * scale, y: originY + markH - CGFloat(p[1] - box[1]) * scale)
  if i == 0 { path.move(to: pt) } else { path.addLine(to: pt) }
}
path.closeSubpath()
out.setFillColor(red: FG.0, green: FG.1, blue: FG.2, alpha: 1)
out.addPath(path)
out.fillPath()

guard let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: args[1]) as CFURL, UTType.png.identifier as CFString, 1, nil) else {
  fputs("cannot write \(args[1])\n", stderr)
  exit(1)
}
CGImageDestinationAddImage(dest, out.makeImage()!, nil)
guard CGImageDestinationFinalize(dest) else { fputs("write failed\n", stderr); exit(1) }
print("ok \(size)px -> \(args[1])")
