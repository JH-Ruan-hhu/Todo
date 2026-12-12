namespace TodoApp;

// Position is normalized: 0 is tucked, 1 is open; velocity is units/ms.
internal readonly record struct MotionState(double Position, double Velocity);
internal readonly struct EdgeMotion
{
    readonly double from, target, velocity, brakeMs, brakeEnd, moveMs;
    readonly bool closing, interrupted;
    public double DurationMs => brakeMs + moveMs;
    public EdgeMotion(double from, bool closing, double velocity, int milliseconds, bool interrupted)
    {
        this.from = Math.Clamp(from, 0, 1); target = closing ? 0 : 1;
        this.closing = closing; this.interrupted = interrupted;
        this.velocity = interrupted ? velocity : 0;
        brakeMs = 0; brakeEnd = this.from;
        if (milliseconds <= 0) { moveMs = 0; return; }
        // Reverse velocity continuously within less than one 60 Hz frame.
        // Limit braking distance to the remaining space before either endpoint.
        if (interrupted && velocity * (target - this.from) < 0)
        {
            double room = velocity > 0 ? 1 - this.from : this.from;
            brakeMs = Math.Min(12, 2 * room / Math.Abs(velocity));
            brakeEnd = Math.Clamp(this.from + velocity * brakeMs / 2, 0, 1);
        }
        double remaining = Math.Abs(target - brakeEnd);
        moveMs = remaining < 1e-9 ? 0 : milliseconds * (interrupted ? Math.Sqrt(remaining) : remaining);
        if (brakeMs == 0 && interrupted && Math.Abs(velocity) > 1e-9)
            moveMs = Math.Min(moveMs, 3 * remaining / Math.Abs(velocity));
    }
    public bool Finished(double elapsedMs) => DurationMs <= 0 || elapsedMs >= DurationMs;
    public MotionState At(double elapsedMs)
    {
        if (Finished(elapsedMs)) return new(target, 0);
        double elapsed = Math.Max(0, elapsedMs);
        if (elapsed < brakeMs)
            return new(from + velocity * elapsed * (1 - elapsed / (2 * brakeMs)), velocity * (1 - elapsed / brakeMs));
        if (moveMs <= 0) return new(target, 0);
        double t = Math.Clamp((elapsed - brakeMs) / moveMs, 0, 1), distance = target - brakeEnd;
        double progress, speed;
        if (interrupted)
        {
            // Hermite preserves the incoming velocity and ends at rest. After
            // braking it starts at rest, without restarting the fast reveal.
            double tangent = brakeMs > 0 ? 0 : velocity * moveMs;
            double position = brakeEnd + distance * t * t * (3 - 2 * t) + tangent * t * (1 - t) * (1 - t);
            double v = (6 * distance * t * (1 - t) + tangent * (1 - 4 * t + 3 * t * t)) / moveMs;
            return new(Math.Clamp(position, 0, 1), v);
        }
        if (closing)
        {
            progress = t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
            speed = t < .5 ? 4 * t : 4 * (1 - t);
        }
        else { progress = t * (2 - t); speed = 2 * (1 - t); }
        return new(brakeEnd + distance * progress, distance * speed / moveMs);
    }
}
