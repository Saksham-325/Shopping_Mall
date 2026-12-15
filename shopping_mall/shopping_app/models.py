from django.db import models
# Create your models here.

class Product(models.Model):
    name = models.CharField(max_length=100)
    price = models.IntegerField()
    category = models.CharField(max_length=50, default='General')
    color = models.CharField(max_length=20, default='#1769f5')
    image = models.ImageField(upload_to='products/', blank=True, null=True)

    def __str__(self):
        return self.name