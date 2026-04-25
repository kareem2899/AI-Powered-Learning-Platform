def feature_enabled(key):
    from models.models import Setting
    s = Setting.query.filter_by(key=f'feature_{key}').first()
    return (s is None) or (s.value not in ('false', '0'))
