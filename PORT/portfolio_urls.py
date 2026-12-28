from django.conf import settings
from django.urls import path
from django.views.generic import TemplateView
from django.views.static import serve

urlpatterns = [
    path('', TemplateView.as_view(template_name='index.html'), name='home'),
    path('index.html', TemplateView.as_view(template_name='index.html'), name='home-file'),
    path('about.html', TemplateView.as_view(template_name='about.html'), name='about'),
    path('projects.html', TemplateView.as_view(template_name='projects.html'), name='projects'),
    path('experience.html', TemplateView.as_view(template_name='experience.html'), name='experience'),
    path('skills.html', TemplateView.as_view(template_name='skills.html'), name='skills'),
    path('education.html', TemplateView.as_view(template_name='education.html'), name='education'),
    path('photos.html', TemplateView.as_view(template_name='photos.html'), name='photos'),
    path('contact.html', TemplateView.as_view(template_name='contact.html'), name='contact'),
    path('styles.css', serve, {'document_root': settings.BASE_DIR, 'path': 'styles.css'}),
    path('portfolio.js', serve, {'document_root': settings.BASE_DIR, 'path': 'portfolio.js'}),
    path('assets/<path:path>', serve, {'document_root': settings.BASE_DIR / 'assets'}),
]
