// Small KF6 adapter for Qt for Python. The window and the connections share a lifetime.
#include <KWindowEffects>
#include <QPainterPath>
#include <QRegion>
#include <QWindow>

extern "C" bool myasecBlur(QWindow *window)
{
    if (!window || !KWindowEffects::isEffectAvailable(KWindowEffects::BlurBehind))
        return false;
    const auto refresh = [window] {
        const int edge = window->windowState() == Qt::WindowMaximized ? 0 : 10;
        QPainterPath shape;
        shape.addRoundedRect(QRectF(0, 0, window->width(), window->height())
                                 .adjusted(edge, edge, -edge, -edge), edge ? 16 : 0, edge ? 16 : 0);
        const QRegion area(shape.toFillPolygon().toPolygon());
        KWindowEffects::enableBlurBehind(window, true, area);
        if (KWindowEffects::isEffectAvailable(KWindowEffects::BackgroundContrast))
            KWindowEffects::enableBackgroundContrast(window, true, 1, 1, 1.5, area);
    };
    QObject::connect(window, &QWindow::widthChanged, window, refresh);
    QObject::connect(window, &QWindow::heightChanged, window, refresh);
    QObject::connect(window, &QWindow::windowStateChanged, window, refresh);
    refresh();
    return true;
}
