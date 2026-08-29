#!/usr/bin/perl
# Minimal static file server for local testing.
#   perl serve.pl [port] [docroot]
use strict;
use warnings;
use IO::Socket::INET;

my $port = shift || 8099;
my $root = shift || '.';

my %TYPES = (
  html => 'text/html; charset=utf-8',
  js   => 'text/javascript; charset=utf-8',
  json => 'application/json; charset=utf-8',
  webmanifest => 'application/manifest+json; charset=utf-8',
  css  => 'text/css; charset=utf-8',
  png  => 'image/png',
  svg  => 'image/svg+xml',
  pdf  => 'application/pdf',
  ico  => 'image/x-icon',
);

my $srv = IO::Socket::INET->new(
  LocalAddr => '127.0.0.1',
  LocalPort => $port,
  Proto     => 'tcp',
  Listen    => 16,
  ReuseAddr => 1,
) or die "cannot bind port $port: $!\n";

$| = 1;
$SIG{CHLD} = 'IGNORE';    # reap workers automatically
print "serving $root on http://127.0.0.1:$port/\n";

while (my $c = $srv->accept) {
  # Fork per connection. The service worker's cache.addAll opens several
  # sockets at once; a single-connection loop stalls and registration fails.
  my $pid = fork();
  if (!defined $pid) { close $c; next; }
  if ($pid) { close $c; next; }     # parent: back to accept

  my $req = <$c>;
  unless (defined $req) { close $c; exit 0; }
  while (my $l = <$c>) { last if $l =~ /^\r?\n$/; }

  my ($method, $path) = $req =~ m{^(\w+)\s+(\S+)};
  $path = '/' unless defined $path;
  $path =~ s/\?.*$//;
  $path =~ s/%([0-9A-Fa-f]{2})/chr(hex($1))/ge;
  $path = '/index.html' if $path eq '/';
  $path =~ s{\.\.}{}g;                      # no directory traversal

  my $file = $root . $path;
  if (-f $file) {
    my ($ext) = $file =~ /\.([A-Za-z0-9]+)$/;
    my $type = $TYPES{ lc($ext || '') } || 'application/octet-stream';
    if (open my $fh, '<:raw', $file) {
      local $/; my $body = <$fh>; close $fh;
      print $c "HTTP/1.0 200 OK\r\nContent-Type: $type\r\n"
             . "Content-Length: " . length($body) . "\r\n"
             . "Cache-Control: no-store\r\n\r\n" . $body;
    }
  } else {
    my $body = "404 not found: $path\n";
    print $c "HTTP/1.0 404 Not Found\r\nContent-Type: text/plain\r\n"
           . "Content-Length: " . length($body) . "\r\n\r\n" . $body;
  }
  close $c;
  exit 0;    # worker done
}
