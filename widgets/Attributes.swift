import ActivityKit
import Foundation

struct ThriveWidgetAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var quote: String
    }
    var sport: String
}
