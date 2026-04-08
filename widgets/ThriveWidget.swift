import WidgetKit
import SwiftUI

// MARK: - Data Model

struct WidgetData: Codable {
    let quote: String
    let sport: String
    let mode: String
    let streak: Int
    let bgColor: String
    let textColor: String
    let updatedAt: String
}

// MARK: - Data Provider

func loadWidgetData() -> WidgetData {
    let appGroup = "group.com.jon.thrive.widget"
    let defaults = UserDefaults(suiteName: appGroup)
    
    if let raw = defaults?.string(forKey: "widget_data"),
       let data = raw.data(using: .utf8),
       let widgetData = try? JSONDecoder().decode(WidgetData.self, from: data) {
        return widgetData
    }
    
    return WidgetData(
        quote: "Cada entreno cuenta. Hoy es el día.",
        sport: "running",
        mode: "impulso",
        streak: 0,
        bgColor: "#1C1510",
        textColor: "#F5F0E8",
        updatedAt: ""
    )
}

func colorFromHex(_ hex: String) -> Color {
    var h = hex.trimmingCharacters(in: .whitespacesAndNewlines)
    if h.hasPrefix("#") { h = String(h.dropFirst()) }
    var rgb: UInt64 = 0
    Scanner(string: h).scanHexInt64(&rgb)
    return Color(
        red: Double((rgb >> 16) & 0xFF) / 255,
        green: Double((rgb >> 8) & 0xFF) / 255,
        blue: Double(rgb & 0xFF) / 255
    )
}

// MARK: - Timeline Provider

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> SimpleEntry {
        SimpleEntry(date: Date(), data: loadWidgetData())
    }
    func getSnapshot(in context: Context, completion: @escaping (SimpleEntry) -> Void) {
        completion(SimpleEntry(date: Date(), data: loadWidgetData()))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<SimpleEntry>) -> Void) {
        let entry = SimpleEntry(date: Date(), data: loadWidgetData())
        let nextUpdate = Calendar.current.date(byAdding: .hour, value: 1, to: Date())!
        let timeline = Timeline(entries: [entry], policy: .after(nextUpdate))
        completion(timeline)
    }
}

struct SimpleEntry: TimelineEntry {
    let date: Date
    let data: WidgetData
}

// MARK: - Widget View

struct ThriveWidgetView: View {
    let data: WidgetData
    @Environment(\.widgetFamily) var family

    var body: some View {
        let bg = colorFromHex(data.bgColor)
        let fg = colorFromHex(data.textColor)
        let fontSize: CGFloat = family == .systemSmall ? 16 : 20

        ZStack {
            bg
            Text(data.quote)
                .font(.system(size: fontSize, weight: .medium, design: .default))
                .foregroundColor(fg)
                .multilineTextAlignment(.center)
                .minimumScaleFactor(0.7)
                .lineSpacing(4)
                .padding(family == .systemSmall ? 16 : 20)
        }
        .if16Available(bg: bg)
    }
}

extension View {
    @ViewBuilder
    func if16Available(bg: Color) -> some View {
        if #available(iOS 17.0, *) {
            self.containerBackground(bg, for: .widget)
        } else {
            self.background(bg)
        }
    }
}

// MARK: - Widget

struct ThriveWidget: Widget {
    let kind: String = "ThriveWidget"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: Provider()) { entry in
            ThriveWidgetView(data: entry.data)
        }
        .configurationDisplayName("Thrive")
        .description("Tu frase motivadora del día.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

@available(iOS 17.0, *)
#Preview(as: .systemSmall) {
    ThriveWidget()
} timeline: {
    SimpleEntry(date: .now, data: WidgetData(
        quote: "Cada entreno cuenta. Hoy es el día.",
        sport: "running", mode: "impulso", streak: 7,
        bgColor: "#1C1510", textColor: "#F5F0E8", updatedAt: ""
    ))
}

@available(iOS 17.0, *)
#Preview(as: .systemMedium) {
    ThriveWidget()
} timeline: {
    SimpleEntry(date: .now, data: WidgetData(
        quote: "Cada entreno cuenta. Hoy es el día.",
        sport: "running", mode: "impulso", streak: 7,
        bgColor: "#1C1510", textColor: "#F5F0E8", updatedAt: ""
    ))
}
