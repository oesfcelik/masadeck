package io.github.oesfcelik.masadeck;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.os.SystemClock;
import android.view.View;

/** Yuvarlak "Bilgisayarı aç" tuşu. Uyandırırken dışa doğru halkalar yayılır. */
final class GucTusu extends View {
    private static final int MOR = 0xff9b7bff, KOYU = 0xff1b1c22;
    private final Paint b = new Paint(Paint.ANTI_ALIAS_FLAG);
    private boolean uyaniyor;

    GucTusu(Context c) {
        super(c);
        setClickable(true);
        setFocusable(true);
        setContentDescription("Bilgisayarı aç");
    }

    void uyaniyor(boolean u) {
        uyaniyor = u;
        setEnabled(!u);
        invalidate();
    }

    @Override public CharSequence getAccessibilityClassName() { return "android.widget.Button"; }

    @Override protected void drawableStateChanged() {
        super.drawableStateChanged();
        invalidate();
    }

    @Override protected void onDraw(Canvas c) {
        float x = getWidth() / 2f, y = getHeight() / 2f, dis = Math.min(x, y), r = dis * .62f;
        b.setStrokeCap(Paint.Cap.ROUND);
        if (uyaniyor) {
            float t = SystemClock.uptimeMillis() % 1800 / 1800f;
            b.setStyle(Paint.Style.STROKE);
            b.setStrokeWidth(dis * .025f);
            for (int i = 0; i < 3; i++) {
                float f = (t + i / 3f) % 1;
                b.setColor(MOR);
                b.setAlpha((int) (200 * (1 - f)));
                c.drawCircle(x, y, r + (dis * .97f - r) * f, b);
            }
            postInvalidateOnAnimation();
        }
        boolean dolu = uyaniyor || isPressed();
        b.setStyle(Paint.Style.FILL);
        b.setColor(dolu ? MOR : KOYU);
        c.drawCircle(x, y, isPressed() ? r * .96f : r, b);
        b.setStyle(Paint.Style.STROKE);
        b.setStrokeWidth(dis * .035f);
        b.setColor(MOR);
        c.drawCircle(x, y, isPressed() ? r * .96f : r, b);
        b.setStrokeWidth(dis * .065f);
        b.setColor(dolu ? 0xff0c0d10 : 0xfff1eee8);
        float k = r * .42f;
        c.drawArc(x - k, y - k, x + k, y + k, -55, 290, false, b);
        c.drawLine(x, y - k * 1.25f, x, y - k * .15f, b);
    }
}
