import AppKit
import PDFKit

let input = URL(fileURLWithPath: CommandLine.arguments[1])
guard let document = PDFDocument(url: input), let cover = document.page(at: 0) else { exit(1) }
if CommandLine.arguments.count > 2 {
    let thumbnail = cover.thumbnail(of: NSSize(width: 480, height: 650), for: .cropBox)
    guard let image = thumbnail.tiffRepresentation,
          let bitmap = NSBitmapImageRep(data: image),
          let jpeg = bitmap.representation(using: .jpeg, properties: [.compressionFactor: 0.9]) else { exit(1) }
    try jpeg.write(to: URL(fileURLWithPath: CommandLine.arguments[2]))
}
for index in 0..<document.pageCount {
    print("\n--- PAGE \(index + 1) ---\n")
    print(document.page(at: index)?.string ?? "")
}
