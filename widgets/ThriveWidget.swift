import WidgetKit
import SwiftUI

// MARK: - Data Model

struct WidgetData: Codable {
    let quote: String
    let sport: String
    let mode: String
    let streak: Int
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
        updatedAt: ""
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

// MARK: - Colors

extension Color {
    static let thriveBackground = Color(red: 0.11, green: 0.08, blue: 0.05)
    static let thriveAccent = Color(red: 0.83, green: 0.32, blue: 0.11)
    static let thriveCream = Color(red: 0.96, green: 0.94, blue: 0.91)
    static let thriveMuted = Color(red: 0.42, green: 0.35, blue: 0.25)
    static let thriveRoble = Color(red: 0.55, green: 0.37, blue: 0.24)
}

// MARK: - Small Widget View

struct SmallWidgetView: View {
    let data: WidgetData
    
    var body: some View {
        ZStack {
            Color.thriveBackground
            
            VStack(alignment: .leading, spacing: 8) {
                Rectangle()
                    .fill(Color.thriveAccent)
                    .frame(width: 24, height: 2)
                
                Spacer()
                
                Text(data.quote)
                    .font(.system(size: 13, weight: .medium))
                    .foregroundColor(Color.thriveCream)
                    .lineLimit(4)
                    .multilineTextAlignment(.leading)
                    .minimumScaleFactor(0.8)
                
                Spacer()
                
                HStack {
                    Text("THRIVE")
                        .font(.system(size: 8, weight: .semibold))
                        .foregroundColor(Color.thriveRoble)
                        .kerning(1.5)
                    
                    Spacer()
                    
                    if data.streak > 0 {
                        HStack(spacing: 2) {
                            Text("🔥")
                                .font(.system(size: 9))
                            Text("\(data.streak)")
                                .font(.system(size: 9, weight: .semibold))
                                .foregroundColor(Color.thriveAccent)
                        }
                    }
                }
            }
            .padding(14)
        }
    }
}

// MARK: - Medium Widget View

struct MediumWidgetView: View {
    let data: WidgetData
    
    var sportIcon: String {
        switch data.sport {
        case "gym": return "dumbbell.fill"
        case "yoga": return "figure.mind.and.body"
        case "cycling": return "bicycle"
        default: return "figure.run"
        }
    }
    
    var modeLabel: String {
        switch data.mode {
        case "calma": return "CALMA"
        case "humor": return "HUMOR"
        case "militar": return "MILITAR"
        default: return "IMPULSO"
        }
    }
    
    var body: some View {
        ZStack {
            Color.thriveBackground
            
            HStack(spacing: 0) {
                Rectangle()
                    .fill(Color.thriveAccent)
                    .frame(width: 3)
                
                VStack(alignment: .leading, spacing: 10) {
                    HStack {
                        HStack(spacing: 4) {
                            Image(systemName: sportIcon)
                                .font(.system(size: 10, weight: .medium))
                                .foregroundColor(Color.thriveAccent)
                            Text(modeLabel)
                                .font(.system(size: 9, weight: .semibold))
                                .foregroundColor(Color.thriveRoble)
                                .kerning(1)
                        }
                        
                        Spacer()
                        
                        if data.streak > 0 {
                            HStack(spacing: 2) {
                                Text("🔥")
                                    .font(.system(size: 10))
                                Text("\(data.streak) días")
                                    .font(.system(size: 9, weight: .semibold))
                                    .foregroundColor(Color.thriveAccent)
                            }
                        }
                    }
                    
                    Text(data.quote)
                        .font(.system(size: 15, weight: .medium))
                        .foregroundColor(Color.thriveCream)
                        .lineLimit(3)
                        .multilineTextAlignment(.leading)
                        .minimumScaleFactor(0.85)
                    
                    Spacer()
                    
                    Text("THRIVE · Sport Motivation")
                        .font(.system(size: 8, weight: .regular))
                        .foregroundColor(Color.thriveMuted)
                        .kerning(0.8)
                }
                .padding(.horizontal, 14)
                .padding(.vertical, 12)
            }
        }
    }
}

// MARK: - Widget Entry View

struct ThriveWidgetEntryView: View {
    var entry: Provider.Entry
    @Environment(\.widgetFamily) var family
    
    var body: some View {
        switch family {
        case .systemSmall:
            SmallWidgetView(data: entry.data)
        case .systemMedium:
            MediumWidgetView(data: entry.data)
        default:
            SmallWidgetView(data: entry.data)
        }
    }
}

// MARK: - Widget Configuration

extension View {
    @ViewBuilder
    func if16Available() -> some View {
        if #available(iOS 17.0, *) {
            self.containerBackground(Color.thriveBackground, for: .widget)
        } else {
            self.background(Color.thriveBackground)
        }
    }
}

struct ThriveWidget: Widget {
    let kind: String = "ThriveWidget"
    
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: Provider()) { entry in
            ThriveWidgetEntryView(entry: entry)
                .if16Available()
        }
        .configurationDisplayName("Thrive")
        .description("Tu frase motivadora del día.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

// MARK: - Preview

@available(iOS 17.0, *)
#Preview(as: .systemSmall) {
    ThriveWidget()
} timeline: {
    SimpleEntry(date: .now, data: WidgetData(
        quote: "Cada entreno cuenta. Hoy es el día.",
        sport: "running",
        mode: "impulso",
        streak: 7,
        updatedAt: ""
    ))
}

@available(iOS 17.0, *)
#Preview(as: .systemMedium) {
    ThriveWidget()
} timeline: {
    SimpleEntry(date: .now, data: WidgetData(
        quote: "Cada entreno cuenta. Hoy es el día.",
        sport: "running",
        mode: "impulso",
        streak: 7,
        updatedAt: ""
    ))
}